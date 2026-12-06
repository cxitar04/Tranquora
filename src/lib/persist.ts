/* Per-person saving through the artifact's private storage (data/users/<id>/...).
   Falls back to memory when storage can't be reached. */
import type { PlanData } from './store'

type Ref = { get(): Promise<{ exists: boolean; data(): Record<string, unknown> | undefined }>; set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
type Coll = { doc(id: string): Ref; get(): Promise<{ docs: { id: string; exists: boolean; data(): Record<string, unknown> | undefined }[] }> }
type DB = { collection(p: string): Coll }

export interface Saver {
  plans: Record<string, PlanData>
  activeId: string | null
  write(plan: PlanData): Promise<void>
  remove(id: string): Promise<void>
  setActive(id: string): Promise<void>
  welcomeSeen: boolean
  setWelcomeSeen(): Promise<void>
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>(r => setTimeout(() => r(null), ms))])
}

export async function openSaver(): Promise<Saver | null> {
  try {
    const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude
    if (!c?.use) return null
    const [db, user] = await withTimeout(Promise.all([c.use('db'), c.use('user')]), 10000) ?? [null, null]
    if (!db || !user) return null
    const id = await (user as { id(): Promise<string | null> }).id()
    if (!id) return null
    const coll = (db as DB).collection(`data/users/${id}`)
    const snap = await withTimeout(coll.get(), 10000)
    if (!snap) return null
    const plans: Record<string, PlanData> = {}
    let activeId: string | null = null
    let welcomeSeen = false
    for (const d of snap.docs) {
      if (!d.exists) continue
      const body = d.data() as Record<string, unknown>
      if (d.id === 'meta') { activeId = (body.activeId as string) ?? null; welcomeSeen = body.welcomeSeen === true }
      else if (d.id.startsWith('plan-') && typeof body.json === 'string') {
        try { const p = JSON.parse(body.json) as PlanData; plans[p.id] = p } catch { /* skip a damaged plan */ }
      }
    }
    // Queue writes so each document gets one write at a time.
    const chains = new Map<string, Promise<void>>()
    const queue = (key: string, fn: () => Promise<void>) => {
      const next = (chains.get(key) ?? Promise.resolve()).catch(() => {}).then(fn)
      chains.set(key, next)
      return next
    }
    const meta = { activeId, welcomeSeen }
    const writeMeta = () => queue('meta', () => coll.doc('meta').set({ ...meta }))
    return {
      plans,
      activeId,
      welcomeSeen,
      setWelcomeSeen: () => { meta.welcomeSeen = true; return writeMeta() },
      write: plan => queue(`plan-${plan.id}`, () => coll.doc(`plan-${plan.id}`).set({ json: JSON.stringify(plan), updatedAt: plan.updatedAt })),
      remove: pid => queue(`plan-${pid}`, () => coll.doc(`plan-${pid}`).delete()),
      setActive: aid => { meta.activeId = aid; return writeMeta() },
    }
  } catch {
    return null
  }
}
