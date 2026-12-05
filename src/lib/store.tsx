import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Campaign, Idea, IdeaOrigin, Post } from './types'
import { blankCampaign, sampleCampaign, sampleIdeas, samplePosts } from './demo'
import { addDaysKey, sortPosts, todayKey, weekdayName } from './dates'
import { findFlags } from './safety'

export type Route = 'today' | 'campaign' | 'ideas' | 'calendar'
export const ROUTES: Route[] = ['today', 'campaign', 'ideas', 'calendar']
export type FieldTip = 'show' | 'listeners' | 'goal' | 'dates' | 'hours' | null

interface Data {
  campaign: Campaign | null
  posts: Post[]
  ideas: Idea[]
  ideaSet: 0 | 1
  ideaOrigin: IdeaOrigin
}

interface Toast { id: number; text: string; undo?: () => void }

const KEY = 'tranquora-v1'

function sampleData(): Data {
  return { campaign: sampleCampaign(), posts: samplePosts(), ideas: sampleIdeas(0), ideaSet: 0, ideaOrigin: 'sample' }
}
function emptyData(): Data {
  return { campaign: null, posts: [], ideas: [], ideaSet: 0, ideaOrigin: 'sample' }
}
function load(): Data {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Data
  } catch { /* storage may be blocked; fall back to the sample */ }
  return sampleData()
}

function readRoute(): Route {
  const h = location.hash.replace('#', '')
  return (ROUTES as string[]).includes(h) ? (h as Route) : 'today'
}

const CONTENT_FIELDS: (keyof Post)[] = ['hook', 'caption', 'hashtags', 'cta', 'clipName', 'platform', 'addEducationLine', 'title']

function useStoreValue() {
  const [data, setData] = useState<Data>(load)
  const [route, setRouteState] = useState<Route>(readRoute)
  const [editorId, setEditorId] = useState<string | null>(null)
  const [justApprovedId, setJustApprovedId] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [highlightIds, setHighlightIds] = useState<string[]>([])
  const [calendarFocus, setCalendarFocus] = useState<string | null>(null)
  const [fieldTip, setFieldTip] = useState<FieldTip>(null)
  const [ideasLoading, setIdeasLoading] = useState(false)
  const [draft, setDraft] = useState<Campaign>(() => data.campaign ?? blankCampaign())
  const [draftErrors, setDraftErrors] = useState<{ showName?: string; topic?: string }>({})
  const [saveError, setSaveError] = useState<string | null>(null)
  const [coachCollapsed, setCoachCollapsed] = useState(false)
  const [coachSheetOpen, setCoachSheetOpen] = useState(false)
  const toastTimer = useRef<number>()

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); setSaveError(null) } catch {
      setSaveError("That didn't save. Check your connection and try again.")
    }
  }, [data])

  useEffect(() => {
    const on = () => { setRouteState(readRoute()); setEditorId(null) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  const go = useCallback((r: Route) => {
    if (location.hash !== `#${r}`) location.hash = r
    setRouteState(r)
    setEditorId(null)
    window.scrollTo({ top: 0 })
  }, [])

  const showToast = useCallback((text: string, undo?: () => void) => {
    window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), text, undo })
    toastTimer.current = window.setTimeout(() => setToast(null), 6000)
  }, [])

  // ---------- demo controls ----------
  const resetSample = useCallback(() => {
    const d = sampleData()
    setData(d); setDraft(d.campaign!); setDraftErrors({}); setEditorId(null)
    showToast('The sample plan is back.')
    go('today')
  }, [go, showToast])

  const startBlank = useCallback(() => {
    setData(emptyData()); setDraft(blankCampaign()); setDraftErrors({}); setEditorId(null)
    showToast('You are starting with no plan.')
    go('today')
  }, [go, showToast])

  const fillSample = useCallback(() => {
    setDraft({ ...sampleCampaign(), id: draft.id === 'camp-sample' ? 'camp-sample' : draft.id })
    setDraftErrors({})
    showToast("Filled with Katrina's sample answers.")
  }, [draft.id, showToast])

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
    setData(d => {
      const sameCampaign = d.campaign?.id === draft.id
      return {
        ...d,
        campaign: { ...draft },
        ideas: sameCampaign && d.ideas.length ? d.ideas : sampleIdeas(0, draft.id),
        posts: sameCampaign ? d.posts : d.posts.filter(p => p.campaignId === draft.id),
      }
    })
    go('ideas')
    setIdeasLoading(true)
    window.setTimeout(() => setIdeasLoading(false), 1100)
    return true
  }, [draft, go])

  // ---------- ideas ----------
  const toggleIdea = useCallback((id: string) => {
    setData(d => {
      const count = d.ideas.filter(i => i.selected).length
      return {
        ...d,
        ideas: d.ideas.map(i => i.id !== id ? i : (i.selected || count < 3) ? { ...i, selected: !i.selected } : i),
      }
    })
  }, [])

  const findNewIdeas = useCallback(() => {
    setIdeasLoading(true)
    window.setTimeout(() => {
      setData(d => {
        const next = (d.ideaSet === 0 ? 1 : 0) as 0 | 1
        return { ...d, ideaSet: next, ideas: sampleIdeas(next, d.campaign?.id) }
      })
      setIdeasLoading(false)
    }, 1300)
  }, [])

  const addToCalendar = useCallback(() => {
    const c = data.campaign
    if (!c) return
    const chosen = data.ideas.filter(i => i.selected)
    if (chosen.length < 1 || chosen.length > 3) return
    const taken = new Set(data.posts.map(p => p.date))
    const platforms = c.platforms.length ? c.platforms : ['Instagram' as const]
    let day = addDaysKey(todayKey() > c.planStart ? todayKey() : c.planStart, 1)
    const created: Post[] = chosen.map((idea, n) => {
      let guard = 0
      while (taken.has(day) && guard++ < 120) day = addDaysKey(day, 1)
      taken.add(day)
      const p: Post = {
        id: `post-${Date.now().toString(36)}-${n}`,
        campaignId: c.id,
        ideaId: idea.id,
        platform: platforms[n % platforms.length],
        date: day,
        time: '12:00',
        title: idea.title,
        clipName: 'Pick a clip from your latest episode',
        clipIsSample: false,
        hook: `${idea.title}: here is what I want you to know.`,
        caption: `${idea.whyNow} ${idea.angle}`,
        hashtags: c.isSample ? '#nervoussystem #breathwork #regulatedresilience' : '',
        cta: 'Follow so you catch the next episode.',
        whyMatters: idea.whyNow.split('. ')[0].replace(/\.?$/, '.'),
        addEducationLine: c.isHealth,
        status: 'draft',
      }
      return p
    })
    setData(d => ({
      ...d,
      posts: [...d.posts, ...created].sort(sortPosts),
      ideas: d.ideas.map(i => ({ ...i, selected: false })),
    }))
    setHighlightIds(created.map(p => p.id))
    setCalendarFocus(created[0].date)
    window.setTimeout(() => setHighlightIds([]), 4000)
    go('calendar')
    showToast(created.length === 1 ? 'Added 1 draft to your calendar.' : `Added ${created.length} drafts to your calendar.`)
  }, [data, go, showToast])

  // ---------- posts ----------
  const updatePost = useCallback((id: string, patch: Partial<Post>) => {
    setJustApprovedId(null)
    setData(d => ({
      ...d,
      posts: d.posts.map(p => {
        if (p.id !== id) return p
        const touchesContent = CONTENT_FIELDS.some(k => k in patch && patch[k] !== p[k]) || ('date' in patch && patch.date !== p.date) || ('time' in patch && patch.time !== p.time)
        const status = p.status === 'approved' && touchesContent ? 'draft' : p.status
        return { ...p, ...patch, status }
      }).sort(sortPosts),
    }))
  }, [])

  const movePost = useCallback((id: string, date: string) => {
    const before = data.posts.find(p => p.id === id)
    if (!before || before.date === date) return
    setData(d => ({ ...d, posts: d.posts.map(p => p.id === id ? { ...p, date } : p).sort(sortPosts) }))
    showToast(`Moved to ${weekdayName(date)}.`, () => {
      setData(d => ({ ...d, posts: d.posts.map(p => p.id === id ? { ...p, date: before.date } : p).sort(sortPosts) }))
      setToast(null)
    })
  }, [data.posts, showToast])

  const approvePost = useCallback((id: string) => {
    const p = data.posts.find(x => x.id === id)
    if (!p) return false
    const flags = data.campaign?.isHealth ? [...findFlags(p.hook, 'hook'), ...findFlags(p.caption, 'caption')] : []
    if (flags.length) return false
    setData(d => ({ ...d, posts: d.posts.map(x => x.id === id ? { ...x, status: 'approved' } : x) }))
    setJustApprovedId(id)
    return true
  }, [data])

  const markPosted = useCallback((id: string) => {
    setData(d => ({ ...d, posts: d.posts.map(x => x.id === id ? { ...x, status: 'posted' } : x) }))
    showToast('Marked as posted. Nice work.')
  }, [showToast])

  const openEditor = useCallback((id: string) => { setJustApprovedId(null); setEditorId(id); setCoachSheetOpen(false) }, [])
  const closeEditor = useCallback(() => { setEditorId(null); setJustApprovedId(null) }, [])

  return {
    ...data, route, go,
    editorId, openEditor, closeEditor, justApprovedId,
    toast, setToast, showToast,
    highlightIds, calendarFocus, setCalendarFocus,
    fieldTip, setFieldTip,
    ideasLoading, toggleIdea, findNewIdeas, addToCalendar,
    draft, setDraft, draftErrors, setDraftErrors, saveCampaign, fillSample,
    updatePost, movePost, approvePost, markPosted,
    resetSample, startBlank, saveError,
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
