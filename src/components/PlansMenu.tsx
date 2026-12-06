import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, CloudOff, Loader2, X } from 'lucide-react'
import { format } from 'date-fns'
import { planName, SAMPLE_PLAN_ID, useStore } from '@/lib/store'
import { Button } from './ui/button'
import { Tag } from './ui/tag'
import { cn } from '@/lib/utils'

export function SaveNote() {
  const { saveState } = useStore()
  if (saveState === 'memory' || saveState === 'loading') return null
  return (
    <p className="flex items-center gap-1.5 text-label font-normal text-ink-muted" role="status" aria-live="polite">
      {saveState === 'saved' && <><Check aria-hidden className="h-4 w-4" />Saved</>}
      {saveState === 'saving' && <><Loader2 aria-hidden className="h-4 w-4 animate-spin motion-reduce:animate-none" />Saving</>}
      {saveState === 'error' && <><CloudOff aria-hidden className="h-4 w-4" />Not saved</>}
    </p>
  )
}

export function ConfirmDialog({ open, title, body, confirm, onConfirm, onCancel }: { open: boolean; title: string; body: string; confirm: string; onConfirm: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    ref.current?.focus()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [open, onCancel])
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] grid place-items-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.32 }} className="absolute inset-0 bg-night/80" onClick={onCancel} aria-hidden />
          <motion.div role="alertdialog" aria-modal="true" aria-labelledby="cd-title" aria-describedby="cd-body"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.32 }}
            className="relative w-full max-w-[440px] rounded-card border border-line/40 bg-studio p-6">
            <h2 id="cd-title" className="font-display text-title">{title}</h2>
            <p id="cd-body" className="mt-2 text-ink-muted">{body}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={onConfirm}>{confirm}</Button>
              <Button ref={ref} variant="second" onClick={onCancel}>Cancel</Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function PlansMenu() {
  const s = useStore()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState<null | { kind: 'delete'; id: string; name: string } | { kind: 'reset' }>(null)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node) && !confirm) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !confirm) setOpen(false) }
    addEventListener('pointerdown', onDown); addEventListener('keydown', onKey)
    return () => { removeEventListener('pointerdown', onDown); removeEventListener('keydown', onKey) }
  }, [open, confirm])

  const list = Object.values(s.plans).sort((a, b) => (a.id === SAMPLE_PLAN_ID ? -1 : b.id === SAMPLE_PLAN_ID ? 1 : b.updatedAt.localeCompare(a.updatedAt)))
  const act = (fn: () => void) => { fn(); setOpen(false) }

  return (
    <div ref={wrap} className="relative">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="plans-panel"
        className="flex min-h-[44px] items-center gap-1.5 rounded-pill border border-line/60 px-4 text-[15px] font-semibold hover:bg-studio">
        My plans<ChevronDown aria-hidden className={cn('h-4 w-4 transition-transform duration-300', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div id="plans-panel" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}
            className="fixed inset-x-3 top-[76px] z-[80] max-h-[calc(100vh-96px)] overflow-y-auto rounded-card border border-line/40 bg-studio p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-[56px] sm:w-[420px]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-heading">My plans</h2>
              <button onClick={() => setOpen(false)} aria-label="Close my plans" className="grid h-11 w-11 place-items-center rounded-pill text-ink-muted hover:text-ink"><X className="h-5 w-5" /></button>
            </div>
            {s.saveState === 'memory' && <p className="mt-1 text-label font-normal text-ink-muted">Saving isn't on here, so these plans last until you close this page.</p>}
            <ul className="mt-3 space-y-3">
              {list.map(p => {
                const isSample = p.id === SAMPLE_PLAN_ID
                const active = p.id === s.activeId
                return (
                  <li key={p.id} className={cn('rounded-[12px] border p-3', active ? 'border-ink' : 'border-line/30')}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{planName(p)}</span>
                      {isSample && <Tag>Sample plan</Tag>}
                      {active && <span className="text-label font-normal text-ink-muted">Open now</span>}
                    </div>
                    <p className="mt-0.5 text-label font-normal text-ink-muted">
                      {p.posts.length} {p.posts.length === 1 ? 'post' : 'posts'}. Changed {format(new Date(p.updatedAt), 'MMM d, h:mm a')}.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {!active && <Button size="sm" variant="second" onClick={() => act(() => s.openPlan(p.id))}>Open</Button>}
                      {isSample ? (
                        <Button size="sm" variant="second" onClick={() => act(s.copySample)}>Make my own copy</Button>
                      ) : (
                        <>
                          <Button size="sm" variant="second" onClick={() => s.duplicatePlan(p.id)}>Duplicate</Button>
                          <Button size="sm" variant="second" onClick={() => setConfirm({ kind: 'delete', id: p.id, name: planName(p) })}>Delete</Button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className="mt-4 flex flex-col items-start gap-1 border-t border-line/25 pt-3">
              <Button variant="quiet" onClick={() => act(s.newPlan)}>Start a new plan</Button>
              <Button variant="quiet" onClick={() => setConfirm({ kind: 'reset' })}>Start over with the sample plan</Button>
              <Button variant="quiet" onClick={() => act(() => s.setWelcomeOpen(true))}>How Tranquora works</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <ConfirmDialog
        open={!!confirm}
        title={confirm?.kind === 'delete' ? `Delete ${confirm.name}?` : 'Start over with the sample plan?'}
        body={confirm?.kind === 'delete' ? 'This removes the plan and all its posts. You can’t undo this.' : 'This puts the sample plan back the way it started. Your own plans stay as they are.'}
        confirm={confirm?.kind === 'delete' ? 'Delete plan' : 'Start over'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm?.kind === 'delete') s.deletePlan(confirm.id)
          else s.resetSample()
          setConfirm(null); setOpen(false)
        }}
      />
    </div>
  )
}
