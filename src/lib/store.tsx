import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { format } from 'date-fns'
import type { Campaign, Idea, IdeaOrigin, Moment, Platform, Post } from './types'
import { blankCampaign, sampleCampaign, sampleIdeas, samplePosts, SAMPLE_CAMPAIGN_ID, SAMPLE_DRAFTS, SAMPLE_MOMENTS, SAMPLE_TRANSCRIPT } from './demo'
import { addDaysKey, fromKey, sortPosts, todayKey, weekdayName } from './dates'
import { findFlags } from './safety'
import { canPlace, findSlot, perWeek } from './schedule'
import { openSaver, type Saver } from './persist'
import { draftPosts, findMoments, freshIdeas } from './ai'

export type Route = 'today' | 'campaign' | 'episodes' | 'ideas' | 'calendar'
export const ROUTES: Route[] = ['today', 'campaign', 'episodes', 'ideas', 'calendar']
export type FieldTip = 'show' | 'listeners' | 'goal' | 'dates' | 'hours' | null
export type SaveState = 'loading' | 'saved' | 'saving' | 'memory' | 'error'

export interface MissedEntry { postId: string; title: string; from: string; to: string; at: string }

/** One saved plan: a campaign row plus its ideas and posts. */
export interface PlanData {
  id: string
  campaign: Campaign | null
  posts: Post[]
  ideas: Idea[]
  ideaSet: 0 | 1
  ideaOrigin: IdeaOrigin
  /** The topic typed in the Ideas topic box, when Claude's ideas came from it. */
  ideaTopic?: string | null
  /** Moments found in the last episode transcript. The transcript itself isn't saved. */
  moments?: Moment[]
  momentsFrom?: 'sample' | 'claude'
  missed: MissedEntry[]
  notice: string | null
  lighterDecisionAt: string | null
  /** Answers typed before the first save of a new plan. */
  draft?: Campaign | null
  createdAt: string
  updatedAt: string
}

interface Toast { id: number; text: string; undo?: () => void }

export const SAMPLE_PLAN_ID = 'sample'
const nowIso = () => new Date().toISOString()
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)

export function freshSamplePlan(): PlanData {
  return {
    id: SAMPLE_PLAN_ID, campaign: sampleCampaign(), posts: samplePosts(), ideas: sampleIdeas(0),
    ideaSet: 0, ideaOrigin: 'sample', missed: [], notice: null, lighterDecisionAt: null,
    createdAt: nowIso(), updatedAt: nowIso(),
  }
}
function emptyPlan(): PlanData {
  return { id: `p${uid()}`, campaign: null, posts: [], ideas: [], ideaSet: 0, ideaOrigin: 'sample', missed: [], notice: null, lighterDecisionAt: null, createdAt: nowIso(), updatedAt: nowIso() }
}
export const planName = (p: PlanData) => p.campaign?.showName?.trim() || 'Untitled plan'

/** Copy a plan with new ids so it can be edited on its own. */
function copyPlan(src: PlanData, name?: string): PlanData {
  const id = `p${uid()}`
  const campId = `camp-${uid()}`
  const ideaMap = new Map<string, string>()
  const ideas = src.ideas.map(i => { const nid = `idea-${uid()}`; ideaMap.set(i.id, nid); return { ...i, id: nid, campaignId: campId } })
  return {
    ...src, id,
    campaign: src.campaign ? { ...src.campaign, id: campId, isSample: false, showName: name ?? src.campaign.showName } : null,
    ideas,
    posts: src.posts.map(p => ({ ...p, id: `post-${uid()}`, campaignId: campId, ideaId: p.ideaId ? ideaMap.get(p.ideaId) ?? null : null })),
    missed: [], notice: null, lighterDecisionAt: null,
    createdAt: nowIso(), updatedAt: nowIso(),
  }
}

/** Move posts whose whole day has passed without being marked posted. */
function processMissed(plan: PlanData): PlanData {
  const today = todayKey()
  const late = plan.posts.filter(p => p.status !== 'posted' && p.date < today).sort(sortPosts)
  if (!late.length || !plan.campaign) return plan
  const limit = perWeek(plan.campaign)
  let posts = plan.posts
  const moved: MissedEntry[] = []
  for (const p of late) {
    const now = format(new Date(), 'HH:mm')
    const from = p.time > now ? today : addDaysKey(today, 1)
    const to = findSlot(posts, p, from, limit) ?? from
    posts = posts.map(x => x.id === p.id ? { ...x, date: to } : x)
    moved.push({ postId: p.id, title: p.title, from: p.date, to, at: today })
  }
  const first = moved[0]
  const yesterday = addDaysKey(today, -1)
  const lead = first.from === yesterday ? "Yesterday's post didn't go out." : `${weekdayName(first.from)}'s post didn't go out.`
  const more = moved.length > 1 ? ` I moved ${moved.length - 1} more to open slots too.` : ''
  return {
    ...plan,
    posts: posts.sort(sortPosts),
    missed: [...plan.missed, ...moved].slice(-50),
    notice: `${lead} I moved it to ${format(fromKey(first.to), "EEEE, MMMM d")}, your next open slot.${more}`,
  }
}

function readRoute(): Route {
  const h = location.hash.replace('#', '')
  return (ROUTES as string[]).includes(h) ? (h as Route) : 'today'
}

const CONTENT_FIELDS: (keyof Post)[] = ['hook', 'caption', 'hashtags', 'cta', 'clipName', 'platform', 'addEducationLine', 'title', 'date', 'time']

function useStoreValue() {
  const [plans, setPlans] = useState<Record<string, PlanData>>(() => ({ [SAMPLE_PLAN_ID]: freshSamplePlan() }))
  const [activeId, setActiveId] = useState<string>(SAMPLE_PLAN_ID)
  const [saveState, setSaveState] = useState<SaveState>('loading')
  const saver = useRef<Saver | null>(null)
  const savedRefs = useRef<Map<string, PlanData>>(new Map())
  const writeTimer = useRef<number>()

  const [route, setRouteState] = useState<Route>(readRoute)
  const [editorId, setEditorId] = useState<string | null>(null)
  const [justApprovedId, setJustApprovedId] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [highlightIds, setHighlightIds] = useState<string[]>([])
  const [calendarFocus, setCalendarFocus] = useState<string | null>(null)
  const [fieldTip, setFieldTip] = useState<FieldTip>(null)
  const [ideasLoading, setIdeasLoading] = useState(false)
  const [aiBusy, setAiBusy] = useState<null | 'ideas' | 'calendar' | 'episode'>(null)
  const [ideasTopicBusy, setIdeasTopicBusy] = useState<string | null>(null)
  const [episodeText, setEpisodeText] = useState('')
  const [draft, setDraft] = useState<Campaign>(() => sampleCampaign())
  const [draftErrors, setDraftErrors] = useState<{ showName?: string; topic?: string }>({})
  const [coachCollapsed, setCoachCollapsed] = useState(false)
  const [coachSheetOpen, setCoachSheetOpen] = useState(false)
  const toastTimer = useRef<number>()
  const [welcomeOpen, setWelcomeOpen] = useState(false)

  const plan = plans[activeId] ?? plans[SAMPLE_PLAN_ID] ?? Object.values(plans)[0]

  /** Change the active plan. Every change stamps updatedAt and is saved after a short pause. */
  const setPlan = useCallback((fn: (p: PlanData) => PlanData) => {
    setPlans(all => {
      const cur = all[activeId] ?? all[SAMPLE_PLAN_ID]
      if (!cur) return all
      const next = fn(cur)
      if (next === cur) return all
      return { ...all, [cur.id]: { ...next, updatedAt: nowIso() } }
    })
  }, [activeId])

  // ---------- load ----------
  useEffect(() => {
    let alive = true
    openSaver().then(s => {
      if (!alive) return
      if (!s) { setSaveState('memory'); setWelcomeOpen(true); return }
      saver.current = s
      const loaded = { ...s.plans }
      const seeded = !loaded[SAMPLE_PLAN_ID]
      if (seeded) loaded[SAMPLE_PLAN_ID] = freshSamplePlan()
      for (const k of Object.keys(loaded)) loaded[k] = processMissed(loaded[k])
      const act = s.activeId && loaded[s.activeId] ? s.activeId : SAMPLE_PLAN_ID
      // Mark loaded versions as saved, so only real changes are written.
      for (const [k, v] of Object.entries(s.plans)) if (loaded[k] === v) savedRefs.current.set(k, v)
      setPlans(loaded)
      setActiveId(act)
      setDraft(loaded[act].campaign ?? loaded[act].draft ?? blankCampaign())
      setSaveState('saved')
      if (!s.welcomeSeen) setWelcomeOpen(true)
    })
    return () => { alive = false }
  }, [])

  // In memory mode, still catch missed posts once.
  useEffect(() => {
    if (saveState !== 'memory') return
    setPlans(all => { const o: typeof all = {}; for (const [k, v] of Object.entries(all)) o[k] = processMissed(v); return o })
  }, [saveState])

  // Check again every minute, so a day rollover is caught while the page is open.
  useEffect(() => {
    let last = todayKey()
    const t = window.setInterval(() => {
      const now = todayKey()
      if (now === last) return
      last = now
      setPlans(all => { const o: typeof all = {}; for (const [k, v] of Object.entries(all)) o[k] = processMissed(v); return o })
    }, 60000)
    return () => window.clearInterval(t)
  }, [])

  // ---------- save ----------
  useEffect(() => {
    const s = saver.current
    if (!s || saveState === 'loading' || saveState === 'memory') return
    const changed = Object.values(plans).filter(p => savedRefs.current.get(p.id) !== p)
    const removed = [...savedRefs.current.keys()].filter(k => !plans[k])
    if (!changed.length && !removed.length) return
    setSaveState('saving')
    window.clearTimeout(writeTimer.current)
    writeTimer.current = window.setTimeout(async () => {
      try {
        for (const p of changed) { await s.write(p); savedRefs.current.set(p.id, p) }
        for (const k of removed) { await s.remove(k); savedRefs.current.delete(k) }
        setSaveState('saved')
      } catch {
        setSaveState('error')
      }
    }, 600)
  }, [plans, saveState])

  useEffect(() => {
    if (saver.current && saveState !== 'loading') saver.current.setActive(activeId).catch(() => {})
  }, [activeId, saveState])

  // ---------- routing ----------
  useEffect(() => {
    const on = () => { setRouteState(readRoute()); setEditorId(null) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  const go = useCallback((r: Route) => {
    if (location.hash !== `#${r}`) location.hash = r
    setRouteState(r)
    setEditorId(null)
    setCoachSheetOpen(false)
    window.scrollTo({ top: 0 })
  }, [])

  const showToast = useCallback((text: string, undo?: () => void) => {
    window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), text, undo })
    toastTimer.current = window.setTimeout(() => setToast(null), 6000)
  }, [])

  // ---------- plans ----------
  const openPlan = useCallback((id: string) => {
    const p = plans[id]
    if (p) setDraft(p.campaign ?? p.draft ?? blankCampaign())
    setActiveId(id); setEditorId(null); setDraftErrors({})
    go('today')
  }, [go, plans])

  const duplicatePlan = useCallback((id: string) => {
    const src = plans[id]
    if (!src) return
    const copy = copyPlan(src, src.campaign ? `${planName(src)} (copy)` : undefined)
    setPlans(all => ({ ...all, [copy.id]: copy }))
    showToast(`Made a copy: ${planName(copy)}.`)
  }, [plans, showToast])

  const copySample = useCallback(() => {
    const src = plans[SAMPLE_PLAN_ID] ?? freshSamplePlan()
    const copy = copyPlan(src, `${planName(src)} (my copy)`)
    setPlans(all => ({ ...all, [copy.id]: copy }))
    setActiveId(copy.id); setDraft(copy.campaign!); setEditorId(null)
    showToast('Your own copy is open. Changes stay in this copy.')
    go('today')
  }, [plans, go, showToast])

  const deletePlan = useCallback((id: string) => {
    if (id === SAMPLE_PLAN_ID) return
    setPlans(all => { const o = { ...all }; delete o[id]; return o })
    if (id === activeId) { setActiveId(SAMPLE_PLAN_ID); setDraft(plans[SAMPLE_PLAN_ID]?.campaign ?? sampleCampaign()); go('today') }
    showToast('Plan deleted.')
  }, [activeId, plans, go, showToast])

  const newPlan = useCallback(() => {
    const p = emptyPlan()
    setPlans(all => ({ ...all, [p.id]: p }))
    setActiveId(p.id); setDraft(blankCampaign()); setDraftErrors({}); setEditorId(null)
    showToast('New plan started.')
    go('today')
  }, [go, showToast])

  /** Close the welcome card for good. */
  const closeWelcome = useCallback(() => {
    setWelcomeOpen(false)
    saver.current?.setWelcomeSeen().catch(() => {})
  }, [])

  const resetSample = useCallback(() => {
    closeWelcome()
    const p = freshSamplePlan()
    setPlans(all => ({ ...all, [SAMPLE_PLAN_ID]: p }))
    setActiveId(SAMPLE_PLAN_ID); setDraft(p.campaign!); setDraftErrors({}); setEditorId(null)
    showToast('The sample plan is fresh again.')
    go('today')
  }, [go, showToast, closeWelcome])

  const fillSample = useCallback(() => {
    setDraft(d => ({ ...sampleCampaign(), id: d.id, isSample: d.id === SAMPLE_CAMPAIGN_ID }))
    setDraftErrors({})
    showToast("Filled with Katrina's sample answers.")
  }, [showToast])

  // Save campaign answers as the user types, once a plan exists.
  useEffect(() => {
    if (!plan) return
    const t = window.setTimeout(() => {
      setPlan(p => {
        if (p.campaign) {
          if (p.campaign.id !== draft.id) return p
          return JSON.stringify(p.campaign) !== JSON.stringify(draft) ? { ...p, campaign: { ...draft } } : p
        }
        return JSON.stringify(p.draft ?? null) !== JSON.stringify(draft) ? { ...p, draft: { ...draft } } : p
      })
    }, 500)
    return () => window.clearTimeout(t)
  }, [draft, plan, setPlan])

  // ---------- campaign ----------
  const saveCampaign = useCallback(() => {
    const errs: typeof draftErrors = {}
    if (!draft.showName.trim()) errs.showName = 'Please add your show name.'
    if (!draft.topic.trim()) errs.topic = 'Please add your topic in a few words.'
    setDraftErrors(errs)
    if (Object.keys(errs).length) {
      setFieldTip('show')
      document.getElementById(errs.showName ? 'f-show' : 'f-topic')?.focus()
      return false
    }
    setPlan(d => {
      const same = d.campaign?.id === draft.id
      return {
        ...d,
        campaign: { ...draft },
        draft: null,
        ideas: same && d.ideas.length ? d.ideas : sampleIdeas(0, draft.id),
        posts: same ? d.posts : d.posts.filter(p => p.campaignId === draft.id),
      }
    })
    go('ideas')
    setIdeasLoading(true)
    window.setTimeout(() => setIdeasLoading(false), 1100)
    return true
  }, [draft, go, setPlan])

  // ---------- ideas ----------
  const toggleIdea = useCallback((id: string) => {
    setPlan(d => {
      const count = d.ideas.filter(i => i.selected).length
      return { ...d, ideas: d.ideas.map(i => i.id !== id ? i : (i.selected || count < 3) ? { ...i, selected: !i.selected } : i) }
    })
  }, [setPlan])

  const findNewIdeas = useCallback(() => {
    setIdeasLoading(true)
    window.setTimeout(() => {
      setPlan(d => {
        const next = (d.ideaSet === 0 ? 1 : 0) as 0 | 1
        return { ...d, ideaSet: next, ideaOrigin: 'sample', ideaTopic: null, ideas: sampleIdeas(next, d.campaign?.id) }
      })
      setIdeasLoading(false)
    }, 1300)
  }, [setPlan])

  const getFreshIdeas = useCallback(async (topic?: string) => {
    const c = plan?.campaign
    if (!c || aiBusy) return
    const t = (topic ?? '').trim() || null
    setAiBusy('ideas'); setIdeasTopicBusy(t)
    const got = await freshIdeas(c, todayKey(), t ?? undefined)
    setAiBusy(null)
    if (!got) { showToast("I couldn't reach Claude just now, so your ideas are still here."); return }
    setPlan(d => ({
      ...d,
      ideaOrigin: 'claude', ideaTopic: t,
      ideas: got.map(i => ({ id: `idea-${uid()}`, campaignId: c.id, ...i, sourceName: null, sourceUrl: null, publishedAt: null, origin: 'claude', selected: false })),
    }))
  }, [plan, aiBusy, setPlan, showToast])

  // ---------- episodes ----------
  /** Finds moments in a transcript. Returns an error line, or null when it worked. */
  const findEpisodeMoments = useCallback(async (text: string): Promise<string | null> => {
    if (aiBusy || !plan) return null
    const t = text.trim()
    if (t.length < 200) return 'Please paste a bit more of the transcript. A few minutes of talking is enough.'
    const isSampleText = t === SAMPLE_TRANSCRIPT.trim()
    let got: { hook: string; quote: string; time: string | null; why: string }[] | null
    setAiBusy('episode')
    if (isSampleText) { await new Promise(r => setTimeout(r, 900)); got = SAMPLE_MOMENTS }
    else got = await findMoments(plan.campaign, t)
    setAiBusy(null)
    if (!got) return "I couldn't reach Claude just now. Your transcript is still here, so try again in a minute."
    setPlan(d => ({ ...d, momentsFrom: isSampleText ? 'sample' : 'claude', moments: got!.map(m => ({ id: `m-${uid()}`, ...m, used: false })) }))
    return null
  }, [aiBusy, plan, setPlan])

  const addMoment = useCallback((id: string) => {
    const m = plan?.moments?.find(x => x.id === id)
    const c = plan?.campaign
    if (!m || !c) return
    setPlan(d => {
      const count = d.ideas.filter(i => i.selected).length
      const title = m.hook.replace(/[.?!]+$/, '').split(' ').slice(0, 8).join(' ')
      const idea: Idea = {
        id: `idea-${uid()}`, campaignId: c.id, title,
        whyNow: m.why, angle: `Use the moment where you say: "${m.quote}"`,
        sourceName: null, sourceUrl: null, publishedAt: null, origin: 'episode',
        selected: count < 3, hook: m.hook, quote: m.quote, time: m.time,
      }
      return { ...d, ideas: [idea, ...d.ideas], moments: d.moments?.map(x => x.id === id ? { ...x, used: true } : x) }
    })
    showToast('Added to your ideas. Tick up to 3, then add them to your calendar.')
  }, [plan, setPlan, showToast])

  const addToCalendar = useCallback(async () => {
    if (aiBusy) return
    const c = plan?.campaign
    if (!c) return
    const chosen = plan.ideas.filter(i => i.selected)
    if (chosen.length < 1 || chosen.length > 3) return
    const limit = perWeek(c)
    const platforms = c.platforms.length ? c.platforms : ['Instagram' as const]
    let posts = [...plan.posts]
    const start = addDaysKey(todayKey() > c.planStart ? todayKey() : c.planStart, 1)
    const created: Post[] = []
    chosen.forEach((idea, n) => {
      const base: Post = {
        id: `post-${uid()}`, campaignId: c.id, ideaId: idea.id,
        platform: platforms[n % platforms.length], date: start, time: '12:00',
        title: idea.title,
        clipName: idea.time ? `Episode clip at ${idea.time}` : 'Pick a clip from your latest episode', clipIsSample: false,
        hook: (c.isSample && SAMPLE_DRAFTS[idea.title]?.hook) || idea.hook || `${idea.title}: here is what I want you to know.`,
        caption: (c.isSample && SAMPLE_DRAFTS[idea.title]?.caption) || (idea.quote ? `"${idea.quote}" ${idea.whyNow}` : `${idea.whyNow} ${idea.angle}`),
        hashtags: c.isSample ? '#nervoussystem #breathwork #regulatedresilience' : '',
        cta: 'Follow so you catch the next episode.',
        whyMatters: idea.whyNow.split('. ')[0].replace(/\.?$/, '.'),
        addEducationLine: c.isHealth,
        status: 'draft',
      }
      const date = findSlot(posts, base, start, limit) ?? start
      const p = { ...base, date }
      posts = [...posts, p]
      created.push(p)
    })
    // The sample plan keeps Katrina's own first drafts so the demo is the same every time.
    if (!c.isSample) setAiBusy('calendar')
    const drafts = c.isSample ? null : await draftPosts(c, chosen.map((i, n) => ({ title: i.title, whyNow: i.whyNow, angle: i.angle, platform: created[n].platform })))
    setAiBusy(null)
    if (drafts) {
      created.forEach((p, n) => {
        const d = drafts[n]
        const upd = { ...p, hook: d.hook || p.hook, caption: d.caption || p.caption, hashtags: d.hashtags || p.hashtags, cta: d.cta || p.cta }
        created[n] = upd
        posts = posts.map(x => x.id === p.id ? upd : x)
      })
    }
    setPlan(d => ({ ...d, posts: posts.sort(sortPosts), ideas: d.ideas.map(i => ({ ...i, selected: false })) }))
    setHighlightIds(created.map(p => p.id))
    setCalendarFocus(created.map(p => p.date).sort()[0])
    window.setTimeout(() => setHighlightIds([]), 4000)
    go('calendar')
    showToast(`${created.length === 1 ? 'Added 1 draft to your calendar.' : `Added ${created.length} drafts to your calendar.`}${drafts ? ' Claude wrote a first version. Make it sound like you.' : ''}`)
  }, [plan, aiBusy, go, showToast, setPlan])

  // ---------- posts ----------
  const updatePost = useCallback((id: string, patch: Partial<Post>) => {
    setJustApprovedId(null)
    setPlan(d => ({
      ...d,
      posts: d.posts.map(p => {
        if (p.id !== id) return p
        const touches = CONTENT_FIELDS.some(k => k in patch && patch[k] !== p[k])
        return { ...p, ...patch, status: p.status === 'approved' && touches ? 'draft' : p.status }
      }).sort(sortPosts),
    }))
  }, [setPlan])

  /** Checks the scheduling rules. Returns a reason when the move isn't allowed. */
  const checkMove = useCallback((id: string, date: string, platform?: Platform): string | null => {
    const p = plan?.posts.find(x => x.id === id)
    if (!p || !plan) return null
    const r = canPlace(plan.posts, platform ? { ...p, platform } : p, date, perWeek(plan.campaign))
    return r.ok ? null : r.reason
  }, [plan])

  /** Moves a post to another day and/or platform, with the scheduling rules and an Undo. */
  const movePost = useCallback((id: string, date: string, platform?: Platform) => {
    const before = plan?.posts.find(p => p.id === id)
    if (!before) return
    const plat = platform ?? before.platform
    if (before.date === date && before.platform === plat) return
    const why = checkMove(id, date, plat)
    if (why) { showToast(why); return }
    const platformChanged = plat !== before.platform
    const backToDraft = platformChanged && before.status === 'approved'
    setPlan(d => ({ ...d, posts: d.posts.map(p => p.id === id ? { ...p, date, platform: plat, status: backToDraft ? 'draft' : p.status } : p).sort(sortPosts) }))
    const where = platformChanged
      ? (date !== before.date ? `Moved to ${plat} on ${weekdayName(date)}.` : `Moved to ${plat}.`)
      : `Moved to ${weekdayName(date)}.`
    showToast(`${where}${backToDraft ? ' It is a draft again, so give it a quick read.' : ''}`, () => {
      setPlan(d => ({ ...d, posts: d.posts.map(p => p.id === id ? { ...p, date: before.date, platform: before.platform, status: before.status } : p).sort(sortPosts) }))
      setToast(null)
    })
  }, [plan, checkMove, showToast, setPlan])

  const deletePost = useCallback((id: string) => {
    const before = plan?.posts.find(p => p.id === id)
    if (!before) return
    setEditorId(null); setJustApprovedId(null)
    setPlan(d => ({ ...d, posts: d.posts.filter(p => p.id !== id) }))
    showToast('Post deleted.', () => {
      setPlan(d => (d.posts.some(p => p.id === id) ? d : { ...d, posts: [...d.posts, before].sort(sortPosts) }))
      setToast(null)
    })
  }, [plan, showToast, setPlan])

  const approvePost = useCallback((id: string) => {
    const p = plan?.posts.find(x => x.id === id)
    if (!p) return false
    const flags = plan.campaign?.isHealth ? [...findFlags(p.hook, 'hook'), ...findFlags(p.caption, 'caption')] : []
    if (flags.length) return false
    setPlan(d => ({ ...d, posts: d.posts.map(x => x.id === id ? { ...x, status: 'approved' } : x) }))
    setJustApprovedId(id)
    return true
  }, [plan, setPlan])

  const markPosted = useCallback((id: string) => {
    setPlan(d => ({ ...d, posts: d.posts.map(x => x.id === id ? { ...x, status: 'posted' } : x) }))
    showToast('Marked as posted. Nice work.')
  }, [showToast, setPlan])

  // ---------- missed posts ----------
  const dismissNotice = useCallback(() => setPlan(d => (d.notice ? { ...d, notice: null } : d)), [setPlan])

  const lighterOffer = useMemo(() => {
    if (!plan?.campaign) return null
    const since = addDaysKey(todayKey(), -7)
    const recent = plan.missed.filter(m => m.from >= since)
    const lastAt = recent.reduce((a, m) => (m.at > a ? m.at : a), '')
    if (recent.length < 2) return null
    if (plan.lighterDecisionAt && plan.lighterDecisionAt >= lastAt) return null
    const current = perWeek(plan.campaign)
    if (current <= 1) return null
    return { missed: recent.length, current, lower: Math.max(1, current - 2) }
  }, [plan])

  const makeLighter = useCallback(() => {
    if (!lighterOffer) return
    const today = todayKey()
    setPlan(d => {
      if (!d.campaign) return d
      const lower = lighterOffer.lower
      const fixed = d.posts.filter(p => !(p.status === 'draft' && p.date >= today))
      const drafts = d.posts.filter(p => p.status === 'draft' && p.date >= today).sort(sortPosts)
      let posts = [...fixed]
      for (const p of drafts) {
        const date = findSlot(posts, p, p.date, lower) ?? p.date
        posts = [...posts, { ...p, date }]
      }
      return { ...d, campaign: { ...d.campaign, postsPerWeek: lower }, posts: posts.sort(sortPosts), lighterDecisionAt: today }
    })
    setDraft(d => ({ ...d, postsPerWeek: lighterOffer.lower }))
    showToast(`Your plan is now ${lighterOffer.lower} ${lighterOffer.lower === 1 ? 'post' : 'posts'} a week. I spread your drafts out.`)
  }, [lighterOffer, setPlan, showToast])

  const keepPlan = useCallback(() => setPlan(d => ({ ...d, lighterDecisionAt: todayKey() })), [setPlan])

  const openEditor = useCallback((id: string) => { setJustApprovedId(null); setEditorId(id); setCoachSheetOpen(false); setToast(null) }, [])
  const closeEditor = useCallback(() => { setEditorId(null); setJustApprovedId(null) }, [])

  return {
    plans, activeId, plan, saveState,
    campaign: plan?.campaign ?? null, posts: plan?.posts ?? [], ideas: plan?.ideas ?? [], ideaOrigin: plan?.ideaOrigin ?? 'sample', ideaTopic: plan?.ideaTopic ?? null, ideasTopicBusy,
    notice: plan?.notice ?? null, dismissNotice, lighterOffer, makeLighter, keepPlan,
    openPlan, duplicatePlan, copySample, deletePlan, newPlan, resetSample,
    route, go,
    editorId, openEditor, closeEditor, justApprovedId,
    toast, setToast, showToast,
    highlightIds, calendarFocus, setCalendarFocus,
    fieldTip, setFieldTip,
    findEpisodeMoments, addMoment, episodeText, setEpisodeText, moments: plan?.moments ?? [], momentsFrom: plan?.momentsFrom ?? null,
    ideasLoading, toggleIdea, findNewIdeas, addToCalendar, getFreshIdeas, aiBusy,
    draft, setDraft, draftErrors, setDraftErrors, saveCampaign, fillSample,
    updatePost, movePost, checkMove, approvePost, markPosted, deletePost,
    welcomeOpen, setWelcomeOpen, closeWelcome,
    coachCollapsed, setCoachCollapsed, coachSheetOpen, setCoachSheetOpen,
  }
}

export type Store = ReturnType<typeof useStoreValue>
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue()
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('StoreProvider missing')
  return v
}

/** Today's task logic, shared by the Today screen and the coach. */
export function useTodayInfo() {
  const { posts, campaign } = useStore()
  return useMemo(() => {
    const today = todayKey()
    const todays = posts.filter(p => p.date === today).sort(sortPosts)
    const openToday = todays.filter(p => p.status !== 'posted')
    const upcoming = posts.filter(p => p.date > today && p.status !== 'posted').sort(sortPosts)
    const task = openToday[0] ?? null
    const nextUp = upcoming[0] ?? null
    const comingUp = task ? (openToday[1] ?? upcoming[0] ?? null) : (upcoming[1] ?? null)
    const caughtUp = !!campaign && todays.length > 0 && openToday.length === 0
    return { today, todays, openToday, task, nextUp, comingUp, caughtUp, hasPlan: !!campaign }
  }, [posts, campaign])
}
