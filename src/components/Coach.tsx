import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronsRight, MessageCircle, Mic, Send, Square, Volume2, X } from 'lucide-react'
import { canListen, prepareListening, speak, startListening, stopSpeaking, useSpeaking, voiceSupported } from '@/lib/voice'
import { useStore, useTodayInfo } from '@/lib/store'
import { coachFor, FIELD_TIPS, STEPS, type CoachAction, type CoachView } from '@/lib/coach'
import { applyFix, findFlags } from '@/lib/safety'
import { askCoach, suggestPost, type CoachContext } from '@/lib/ai'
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
      case 'episodes': return coachFor('episodes')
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
    (view.button.action === 'add-to-calendar' && (selectedIdeas < 1 || selectedIdeas > 3 || !!s.aiBusy)) ||
    (view.button.action === 'open-today-post' && !t.task)

  const run = (a: CoachAction) => {
    switch (a) {
      case 'go-campaign': return s.go('campaign')
      case 'go-calendar': return s.go('calendar')
      case 'go-today': return s.go('today')
      case 'go-ideas': return s.go('ideas')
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
  const screenName = editorPost ? 'Post editor' : { today: 'Today', campaign: 'Campaign (the brief)', episodes: 'Episodes (find moments in a transcript)', ideas: 'Ideas', calendar: 'Calendar' }[s.route]
  const ctx: CoachContext = { screen: screenName, step: `${view.step}. ${STEPS[view.step - 1]}`, campaign: s.campaign, post: editorPost }
  return { view, run, disabled, ctx, editorPost, updatePost: s.updatePost, aiBusy: s.aiBusy, tipKey: s.route === 'campaign' && !editorPost ? s.fieldTip : null }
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

type Answer = { label: string; text: string; suggestion?: { hook: string; caption: string }; fromClaude: boolean }

export function CoachBody({ onCollapse, onClose }: { onCollapse?: () => void; onClose?: () => void }) {
  const { view, run, disabled, tipKey, ctx, editorPost, updatePost } = useCoach()
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const [question, setQuestion] = useState('')
  const callId = useRef(0)
  const answerRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (answer || pending) answerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [answer, pending])
  useEffect(() => { callId.current++; setAnswer(null); setPending(null) }, [view.key])
  const speaking = useSpeaking()
  const canSpeak = voiceSupported()
  // Stop reading when the tip changes or the coach closes.
  useEffect(() => { if (speaking === 'tip' || speaking === 'answer') stopSpeaking() }, [view.key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeaking(), [])
  useEffect(() => { if (speaking === 'answer') stopSpeaking() }, [answer]) // eslint-disable-line react-hooks/exhaustive-deps
  const tipText = `${view.now} ${tipKey ? FIELD_TIPS[tipKey] : ''} Why: ${view.why} Next: ${view.next}`
  const toggle = (id: 'tip' | 'answer', text: string) => (speaking === id ? stopSpeaking() : speak(id, text))

  // Ask by voice: the mic types the question, sends it, and the answer is read aloud.
  const [micReady, setMicReady] = useState(false)
  const [listening, setListening] = useState(false)
  const [micNote, setMicNote] = useState<string | null>(null)
  const stopMic = useRef<(() => void) | null>(null)
  const speakNext = useRef(false)
  useEffect(() => { prepareListening().then(() => setMicReady(canListen())) }, [])
  useEffect(() => () => stopMic.current?.(), [])
  useEffect(() => {
    if (!speakNext.current || !answer || pending) return
    speakNext.current = false
    if (canSpeak) speak('answer', [answer.text, answer.suggestion?.hook, answer.suggestion?.caption].filter(Boolean).join(' '))
  }, [answer, pending]) // eslint-disable-line react-hooks/exhaustive-deps

  const scripted: Record<(typeof CHIPS)[number], string> = {
    'Why this step?': view.why,
    "What's next?": view.next,
    'Help me write it': view.help,
  }

  const ask = async (label: string, q: string, fallback: string, write?: boolean) => {
    if (pending) return
    const id = ++callId.current
    setPending(label); setAnswer(null)
    if (write && editorPost) {
      const sug = await suggestPost(ctx)
      if (id !== callId.current) return
      setPending(null)
      setAnswer(sug
        ? { label, text: 'Here is a new hook and caption in your tone. Nothing changes until you tap "Use this".', suggestion: sug, fromClaude: true }
        : { label, text: fallback, fromClaude: false })
      return
    }
    const text = await askCoach(q, ctx)
    if (id !== callId.current) return
    setPending(null)
    setAnswer({ label, text: text ?? fallback, fromClaude: !!text })
  }

  const onChip = (c: (typeof CHIPS)[number]) => {
    if (answer?.label === c && !pending) { setAnswer(null); return }
    const q = c === 'Why this step?' ? 'Why does this step matter right now?'
      : c === "What's next?" ? 'What should I do next?'
      : 'Help me write the words for this step.'
    ask(c, q, scripted[c], c === 'Help me write it')
  }

  const onMic = () => {
    if (listening) { stopMic.current?.(); return }
    if (pending) return
    stopSpeaking(); setMicNote(null); setQuestion('')
    setListening(true)
    stopMic.current = startListening({
      onText: t => setQuestion(t),
      onDone: t => {
        setListening(false); stopMic.current = null
        const q = t.trim()
        if (!q) { setMicNote("I didn't hear anything. Tap the microphone and try again."); return }
        setQuestion('')
        speakNext.current = true
        ask(q, q, `${view.now} ${view.next}`)
      },
      onError: msg => { setListening(false); stopMic.current = null; setMicNote(msg); setMicReady(canListen()) },
    })
  }

  const onAsk = (e: React.FormEvent) => {
    e.preventDefault()
    const q = question.trim()
    if (!q || pending) return
    setQuestion('')
    ask(q, q, `${view.now} ${view.next}`)
  }

  return (
    <section aria-label="Your coach" className="rounded-card border border-sunrise bg-studio p-5">
      <div className="flex items-center justify-between gap-2">
        <Tag coach>Your coach</Tag>
        {canSpeak && (
          <button onClick={() => toggle('tip', tipText)} aria-pressed={speaking === 'tip'}
            className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-pill border border-line/60 px-3 text-label hover:bg-night/40">
            {speaking === 'tip' ? <Square aria-hidden className="h-3.5 w-3.5" /> : <Volume2 aria-hidden className="h-4 w-4" />}
            {speaking === 'tip' ? 'Stop' : 'Listen'}
            <span className="sr-only"> {speaking === 'tip' ? 'reading the tip' : 'to this tip'}</span>
          </button>
        )}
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
            onClick={() => onChip(c)}
            disabled={!!pending}
            aria-pressed={answer?.label === c}
            className={cn(
              'min-h-[44px] rounded-pill border px-3 py-1.5 text-label transition-colors duration-300 disabled:cursor-not-allowed',
              answer?.label === c || pending === c ? 'border-ink bg-ink text-night' : 'border-line text-ink hover:bg-night/40',
            )}
          >
            {c}
          </button>
        ))}
      </div>
      <div aria-live="polite" ref={answerRef}>
        {pending && (
          <p className="mt-3 flex items-center gap-2 text-ink-muted" role="status">
            <span aria-hidden className="pulse-dot h-2.5 w-2.5 rounded-pill bg-sunrise" />Thinking...
          </p>
        )}
        <AnimatePresence initial={false}>
          {answer && !pending && (
            <motion.div {...fade} className="mt-3 rounded-[12px] border border-line/40 p-3">
              <p className="flex items-center gap-1.5 text-label text-ink-muted"><MessageCircle aria-hidden className="h-4 w-4 shrink-0" /><span className="truncate">{answer.label}</span></p>
              <p className="mt-1">{answer.text}</p>
              {canSpeak && (
                <button onClick={() => toggle('answer', [answer.text, answer.suggestion?.hook, answer.suggestion?.caption].filter(Boolean).join(' '))}
                  aria-pressed={speaking === 'answer'}
                  className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-pill px-1 text-label text-ink-muted underline underline-offset-4 hover:text-ink">
                  {speaking === 'answer' ? <Square aria-hidden className="h-3.5 w-3.5" /> : <Volume2 aria-hidden className="h-4 w-4" />}
                  {speaking === 'answer' ? 'Stop' : 'Listen to this answer'}
                </button>
              )}
              {answer.suggestion && editorPost && (
                <div className="mt-3 space-y-2">
                  <div>
                    <p className="text-label uppercase tracking-[0.16em] text-ink-muted">Hook</p>
                    <p className="font-semibold">{answer.suggestion.hook}</p>
                  </div>
                  <div>
                    <p className="text-label uppercase tracking-[0.16em] text-ink-muted">Caption</p>
                    <p>{answer.suggestion.caption}</p>
                  </div>
                  <Button size="sm" variant="second" onClick={() => {
                    updatePost(editorPost.id, { hook: answer.suggestion!.hook, caption: answer.suggestion!.caption })
                    setAnswer({ label: answer.label, text: 'Done. Your new hook and caption are in the post. Read them, check the safety box, then approve.', fromClaude: false })
                  }}>Use this</Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <form onSubmit={onAsk} className="mt-4">
        <label htmlFor="coach-ask" className="text-label uppercase tracking-[0.16em] text-ink-muted">Ask your coach</label>
        <div className="mt-1.5 flex gap-2">
          <input
            id="coach-ask"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            maxLength={400}
            placeholder="How long should my clip be?"
            className="min-h-[44px] w-full rounded-input border border-line bg-night px-3 text-body text-ink placeholder:text-ink-muted/70"
          />
          {micReady && (
            <button type="button" onClick={onMic} disabled={!!pending && !listening} aria-pressed={listening}
              aria-label={listening ? 'Stop listening and send' : 'Ask out loud'}
              className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-pill border disabled:opacity-50', listening ? 'border-sunrise bg-sunrise text-ink-on-bright' : 'border-line text-ink')}>
              {listening ? <Square aria-hidden className="h-4 w-4" /> : <Mic aria-hidden className="h-4 w-4" />}
            </button>
          )}
          <button type="submit" disabled={!!pending || !question.trim()} aria-label="Ask"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-pill border border-line text-ink disabled:opacity-50">
            <Send aria-hidden className="h-4 w-4" />
          </button>
        </div>
      </form>

      <p className="mt-2 text-label font-normal text-ink-muted" aria-live="polite">
        {listening ? "Listening... Ask your question. I'll send it when you stop talking." : micNote}
      </p>
      <p className="mt-2 text-label font-normal text-ink-muted">I help you plan. I don't give health or medical advice.</p>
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
          className={cn('fixed right-4 z-[58] grid h-16 w-16 place-items-center rounded-pill bg-sunrise text-ink-on-bright text-label font-bold shadow-lg lg:hidden', editorId ? 'bottom-4' : 'bottom-[92px]')}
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
