import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronsRight, MessageCircle, X } from 'lucide-react'
import { useStore, useTodayInfo } from '@/lib/store'
import { coachFor, FIELD_TIPS, STEPS, type CoachAction, type CoachView } from '@/lib/coach'
import { applyFix, findFlags } from '@/lib/safety'
import { Button } from './ui/button'
import { Tag } from './ui/tag'
import { cn } from '@/lib/utils'

const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.32 } }

export function useCoach() {
  const s = useStore()
  const t = useTodayInfo()
  const editorPost = s.editorId ? s.posts.find(p => p.id === s.editorId) ?? null : null
  const flags = useMemo(() => {
    if (!editorPost || !s.campaign?.isHealth) return []
    return [...findFlags(editorPost.hook, 'hook'), ...findFlags(editorPost.caption, 'caption')]
  }, [editorPost, s.campaign?.isHealth])

  const view: CoachView = useMemo(() => {
    if (editorPost) {
      if (s.justApprovedId === editorPost.id) return coachFor('editor-approved')
      if (flags.length) return coachFor('editor-flagged', { flagWord: flags[0].text, flagFix: flags[0].suggestion })
      return coachFor('editor')
    }
    switch (s.route) {
      case 'campaign': return coachFor('campaign')
      case 'ideas': return coachFor('ideas')
      case 'calendar': return coachFor(s.posts.some(p => p.status === 'draft') ? 'calendar-drafts' : 'calendar-clear')
      default:
        if (!t.hasPlan) return coachFor('today-empty')
        if (t.task) return coachFor('today-plan', { todayCount: t.openToday.length })
        return coachFor('today-caughtup')
    }
  }, [editorPost, flags, s.justApprovedId, s.route, s.posts, t])

  const selectedIdeas = s.ideas.filter(i => i.selected).length
  const disabled =
    (view.button.action === 'add-to-calendar' && (selectedIdeas < 1 || selectedIdeas > 3)) ||
    (view.button.action === 'open-today-post' && !t.task)

  const run = (a: CoachAction) => {
    switch (a) {
      case 'go-campaign': return s.go('campaign')
      case 'go-calendar': return s.go('calendar')
      case 'go-today': return s.go('today')
      case 'open-today-post': return t.task && s.openEditor(t.task.id)
      case 'save-campaign': return s.saveCampaign()
      case 'add-to-calendar': return s.addToCalendar()
      case 'open-next-draft': {
        const d = s.posts.find(p => p.status === 'draft')
        if (d) { s.setCalendarFocus(d.date); s.openEditor(d.id) }
        return
      }
      case 'focus-approve': {
        const el = document.getElementById('approve-box')
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus()
        s.setCoachSheetOpen(false)
        return
      }
      case 'use-calmer-words': {
        if (!editorPost || !flags[0]) return
        const f = flags[0]
        s.updatePost(editorPost.id, { [f.field]: applyFix(editorPost[f.field], f) })
        return
      }
    }
  }
  return { view, run, disabled, tipKey: s.route === 'campaign' && !editorPost ? s.fieldTip : null }
}

function StepTracker({ step }: { step: number }) {
  return (
    <ol className="mt-3 space-y-1" aria-label="Your progress">
      {STEPS.map((name, i) => {
        const n = i + 1
        const state = n < step ? 'Done' : n === step ? 'You are here' : 'Coming up'
        return (
          <li
            key={name}
            aria-current={n === step ? 'step' : undefined}
            className={cn('flex items-center gap-3 rounded-[12px] px-3 py-1 border', n === step ? 'border-sunrise' : 'border-transparent')}
          >
            <span
              aria-hidden
              className={cn(
                'grid h-7 w-7 shrink-0 place-items-center rounded-pill text-label font-bold',
                n < step && 'bg-line text-night',
                n === step && 'bg-sunrise text-ink-on-bright',
                n > step && 'border-2 border-line text-ink',
              )}
            >
              {n < step ? <Check className="h-4 w-4" strokeWidth={3} /> : n}
            </span>
            <span className="leading-tight">
              <span className="block font-semibold">{name}</span>
              <span className="block text-label font-normal text-ink-muted">{state}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function CoachAlerts() {
  const { notice, dismissNotice, lighterOffer, makeLighter, keepPlan } = useStore()
  if (!notice && !lighterOffer) return null
  return (
    <div className="mt-4 space-y-3" aria-live="polite">
      {notice && (
        <div className="rounded-[12px] border border-sunrise/70 p-4">
          <p>{notice}</p>
          <Button size="sm" variant="second" className="mt-3" onClick={dismissNotice}>Got it</Button>
        </div>
      )}
      {lighterOffer && (
        <div className="rounded-[12px] border border-sunrise/70 p-4">
          <p>
            You missed {lighterOffer.missed} posts this week. Want a lighter plan? I'd go from {lighterOffer.current} to {lighterOffer.lower} {lighterOffer.lower === 1 ? 'post' : 'posts'} a week.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="second" onClick={makeLighter}>Make it lighter</Button>
            <Button size="sm" variant="second" onClick={keepPlan}>Keep my plan</Button>
          </div>
        </div>
      )}
    </div>
  )
}

const CHIPS = ["Why this step?", "What's next?", 'Help me write it'] as const

export function CoachBody({ onCollapse, onClose }: { onCollapse?: () => void; onClose?: () => void }) {
  const { view, run, disabled, tipKey } = useCoach()
  const [answer, setAnswer] = useState<{ chip: string; text: string } | null>(null)
  useEffect(() => setAnswer(null), [view.key])

  const answers: Record<(typeof CHIPS)[number], string> = {
    'Why this step?': view.why,
    "What's next?": view.next,
    'Help me write it': view.help,
  }

  return (
    <section aria-label="Your coach" className="rounded-card border border-sunrise bg-studio p-5">
      <div className="flex items-center justify-between gap-2">
        <Tag coach>Your coach</Tag>
        {onCollapse && (
          <button onClick={onCollapse} className="grid h-11 w-11 place-items-center rounded-pill text-ink-muted hover:text-ink" aria-label="Hide the coach">
            <ChevronsRight className="h-5 w-5" />
          </button>
        )}
        {onClose && (
          <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-pill text-ink-muted hover:text-ink" aria-label="Close the coach">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <CoachAlerts />

      <StepTracker step={view.step} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={view.key + (tipKey ?? '')} {...fade} aria-live="polite">
          <div className="mt-4 space-y-2.5 border-t border-line/25 pt-4">
            <div>
              <p className="text-label uppercase tracking-[0.16em] text-ink-muted">Now</p>
              <p className="font-semibold">{view.now}</p>
              {tipKey && (
                <p className="mt-2 border-l-2 border-line pl-3 text-[15px] text-ink-muted">
                  <span className="sr-only">Tip: </span>{FIELD_TIPS[tipKey]}
                </p>
              )}
            </div>
            <div>
              <p className="text-label uppercase tracking-[0.16em] text-ink-muted">Why</p>
              <p>{view.why}</p>
            </div>
            <div>
              <p className="text-label uppercase tracking-[0.16em] text-ink-muted">Next</p>
              <p>{view.next}</p>
            </div>
          </div>
          <Button size="block" className="mt-3" disabled={disabled} onClick={() => run(view.button.action)}>
            {view.button.label}
          </Button>
          {disabled && view.button.action === 'add-to-calendar' && (
            <p className="mt-2 text-label font-normal text-ink-muted">Tick 1 to 3 ideas first.</p>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-3 flex flex-wrap gap-2" aria-label="Quick questions">
        {CHIPS.map(c => (
          <button
            key={c}
            onClick={() => setAnswer(answer?.chip === c ? null : { chip: c, text: answers[c] })}
            aria-pressed={answer?.chip === c}
            className={cn(
              'min-h-[44px] rounded-pill border px-3 py-1.5 text-label transition-colors duration-300',
              answer?.chip === c ? 'border-ink bg-ink text-night' : 'border-line text-ink hover:bg-night/40',
            )}
          >
            {c}
          </button>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {answer && (
          <motion.div {...fade} className="mt-3 rounded-[12px] border border-line p-3" aria-live="polite">
            <p className="flex items-center gap-1.5 text-label uppercase tracking-[0.16em] text-ink-muted"><MessageCircle aria-hidden className="h-4 w-4" />{answer.chip}</p>
            <p className="mt-1">{answer.text}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-3 text-label font-normal text-ink-muted">I help you plan. I don't give health or medical advice.</p>
    </section>
  )
}

/** Desktop: fixed 360px column, collapsible to a thin tab. */
export function CoachAside() {
  const { coachCollapsed, setCoachCollapsed } = useStore()
  if (coachCollapsed) {
    return (
      <button
        onClick={() => setCoachCollapsed(false)}
        className="sticky top-[104px] z-[55] hidden h-[160px] w-11 shrink-0 flex-col items-center justify-center gap-2 rounded-l-card border-2 border-r-0 border-sunrise bg-studio lg:flex"
        aria-label="Open the coach"
      >
        <span className="h-2.5 w-2.5 rounded-pill bg-sunrise" aria-hidden />
        <span className="text-label [writing-mode:vertical-rl] rotate-180">Coach</span>
      </button>
    )
  }
  return (
    <aside className="sticky top-[104px] z-[55] hidden max-h-[calc(100vh-120px)] w-[360px] shrink-0 overflow-y-auto pb-6 lg:block">
      <CoachBody onCollapse={() => setCoachCollapsed(true)} />
    </aside>
  )
}

/** Under 1024px: round sunrise button plus bottom sheet. */
export function CoachMobile() {
  const { coachSheetOpen, setCoachSheetOpen, editorId, notice, lighterOffer } = useStore()
  const { view } = useCoach()
  const tipKey = `${view.key}|${notice ?? ''}|${lighterOffer ? 'offer' : ''}`
  const [seen, setSeen] = useState<string>(`${view.key}||`)
  useEffect(() => { if (coachSheetOpen) setSeen(tipKey) }, [coachSheetOpen, tipKey])
  const hasTip = seen !== tipKey

  return (
    <>
      {!coachSheetOpen && (
        <button
          onClick={() => setCoachSheetOpen(true)}
          className={cn('fixed right-4 z-[55] grid h-16 w-16 place-items-center rounded-pill bg-sunrise text-ink-on-bright text-label font-bold shadow-lg lg:hidden', editorId ? 'bottom-4' : 'bottom-[92px]')}
          aria-label={hasTip ? 'Coach, new tip' : 'Coach'}
        >
          Coach
          {hasTip && <span aria-hidden className="absolute right-1 top-1 h-3.5 w-3.5 rounded-pill border-2 border-sunrise bg-night" />}
        </button>
      )}
      <AnimatePresence>
        {coachSheetOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div {...fade} className="absolute inset-0 bg-night/70" onClick={() => setCoachSheetOpen(false)} aria-hidden />
            <motion.div
              role="dialog" aria-modal="true" aria-label="Your coach"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.32, ease: 'easeOut' }}
              className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-card bg-night p-2 pb-[max(8px,env(safe-area-inset-bottom))]"
            >
              <CoachBody onClose={() => setCoachSheetOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
