import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore, useTodayInfo } from '@/lib/store'
import { buildCoachContext, startVoice, type VoiceError, type VoiceSession, type VoiceState } from '@/lib/voice'
import { Button } from './ui/button'
import { cn } from '@/lib/utils'

const CODE_KEY = 'tranquora-coach-code'
const COOKIE_KEY = 'tranquora_coach_code'
const MAX_SECONDS = 300

// Some embedded browsers and privacy settings block saved data, which made the
// orb ask for the code on every visit. Keep it in memory for the visit and mirror
// it in session storage, local storage and a cookie so at least one store survives.
let remembered = ''

const readCode = () => {
  if (remembered) return remembered
  for (const store of [localStorage, sessionStorage]) {
    try {
      const v = store.getItem(CODE_KEY)
      if (v) { remembered = v; return v }
    } catch { /* storage unavailable */ }
  }
  try {
    const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_KEY}=([^;]*)`))
    if (m?.[1]) { remembered = decodeURIComponent(m[1]); return remembered }
  } catch { /* cookies unavailable */ }
  return ''
}

const saveCode = (c: string) => {
  remembered = c
  for (const store of [localStorage, sessionStorage]) {
    try { store.setItem(CODE_KEY, c) } catch { /* storage unavailable */ }
  }
  try { document.cookie = `${COOKIE_KEY}=${encodeURIComponent(c)};max-age=31536000;path=/;samesite=strict;secure` } catch { /* cookies unavailable */ }
}

const forgetCode = () => {
  remembered = ''
  for (const store of [localStorage, sessionStorage]) {
    try { store.removeItem(CODE_KEY) } catch { /* storage unavailable */ }
  }
  try { document.cookie = `${COOKIE_KEY}=;max-age=0;path=/` } catch { /* cookies unavailable */ }
}

// True when this page refuses to keep anything, so the helper text can explain
// why the code cannot be remembered here.
const storageBlocked = () => {
  if (remembered) return false
  try {
    localStorage.setItem(CODE_KEY, '~t')
    const ok = localStorage.getItem(CODE_KEY) === '~t'
    localStorage.removeItem(CODE_KEY)
    return !ok
  } catch { return true }
}

const STATUS: Record<VoiceState, string> = {
  idle: 'Tap to talk',
  connecting: 'Connecting...',
  listening: 'Listening',
  speaking: 'Speaking',
  ending: 'Finishing...',
  error: 'Tap to try again',
}

/* Styles live here so the rest of the app stays untouched. The orb breathes in for 4 seconds and out for 6.
   Motion is switched off for people who ask their device for less movement. */
const CSS = `
.tq-orb{position:relative;display:block;width:64px;height:64px;border:0;padding:0;border-radius:9999px;background:transparent;cursor:pointer;-webkit-tap-highlight-color:transparent}
.tq-orb__body{position:absolute;inset:0;border-radius:9999px;animation:tq-breathe 10s ease-in-out infinite}
.tq-orb__glow{position:absolute;inset:-28px;border-radius:9999px;filter:blur(8px);opacity:.9;
  background:radial-gradient(closest-side,rgba(176,192,248,.8),rgba(131,150,214,.3) 52%,rgba(131,150,214,0) 74%);
  transform:scale(calc(1 + var(--tq-level,0) * .4));transition:opacity .8s ease}
.tq-orb__core{position:absolute;inset:0;border-radius:9999px;
  background:radial-gradient(circle at 34% 28%,#ffffff 0%,#e1e8ff 16%,#aab9ef 44%,#6c82cd 74%,#3a52a8 100%);
  box-shadow:0 0 30px 6px rgba(131,150,214,.55),inset 0 -7px 15px rgba(15,30,77,.45);
  transition:box-shadow .8s ease,filter .8s ease}
.tq-orb__ring{position:absolute;inset:0;border-radius:9999px;border:2px solid rgba(201,211,245,.7);opacity:0;pointer-events:none}
@media (min-width:1024px){.tq-orb{width:56px;height:56px}}
.tq-orb[data-state="connecting"] .tq-orb__body{animation:tq-wait 1.8s ease-in-out infinite}
.tq-orb[data-state="listening"] .tq-orb__ring{animation:tq-ripple 3.4s ease-out infinite}
.tq-orb[data-state="listening"] .tq-orb__body{animation:none;transform:scale(calc(1 + var(--tq-level,0) * .1));transition:transform .12s linear}
.tq-orb[data-state="listening"] .tq-orb__glow{opacity:1}
.tq-orb[data-state="speaking"] .tq-orb__body{animation:none;transform:scale(calc(1 + var(--tq-level,0) * .16));transition:transform .08s linear}
.tq-orb[data-state="speaking"] .tq-orb__glow{opacity:1;
  background:radial-gradient(closest-side,rgba(255,236,150,.5),rgba(131,150,214,.3) 52%,rgba(131,150,214,0) 74%)}
.tq-orb[data-state="speaking"] .tq-orb__core{filter:brightness(1.08)}
.tq-orb[data-state="ending"] .tq-orb__body{animation:tq-wait 1.8s ease-in-out infinite}
.tq-orb[data-state="error"] .tq-orb__glow{opacity:.35}
@keyframes tq-breathe{0%{transform:scale(1)}40%{transform:scale(1.08)}100%{transform:scale(1)}}
@keyframes tq-wait{0%,100%{opacity:.7}50%{opacity:1}}
@keyframes tq-ripple{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.9);opacity:0}}
@media (prefers-reduced-motion:reduce){
  .tq-orb__body,.tq-orb__ring,.tq-orb[data-state] .tq-orb__body,.tq-orb[data-state] .tq-orb__ring{animation:none!important;transform:none!important;transition:none!important}
  .tq-orb__glow{transform:none!important;transition:none!important}
}
`

export function CoachOrb() {
  const store = useStore()
  const today = useTodayInfo()
  const [state, setState] = useState<VoiceState>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [askCode, setAskCode] = useState(false)
  const [codeDraft, setCodeDraft] = useState('')
  const [intro, setIntro] = useState(true)
  const orbRef = useRef<HTMLButtonElement>(null)
  const session = useRef<VoiceSession | null>(null)

  // Always read the newest plan when you tap, without restarting anything.
  const latest = useRef({ campaign: store.campaign, posts: store.posts, today })
  latest.current = { campaign: store.campaign, posts: store.posts, today }

  const onLevel = useCallback((mic: number, remote: number) => {
    orbRef.current?.style.setProperty('--tq-level', Math.max(mic * 0.6, remote).toFixed(3))
  }, [])

  const begin = useCallback(async (code: string) => {
    setMessage(null)
    setAskCode(false)
    const { campaign, posts, today: t } = latest.current
    const context = buildCoachContext({ campaign, posts, today: t.today, todays: t.todays, nextUp: t.nextUp, caughtUp: t.caughtUp })
    session.current = await startVoice({
      context,
      accessCode: code,
      maxSeconds: MAX_SECONDS,
      onState: s => { setState(s); if (s === 'idle' || s === 'error') session.current = null },
      onLevel,
      onProblem: (e: VoiceError) => {
        if (e.kind === 'access') { forgetCode(); setCodeDraft(''); setAskCode(true) }
        setMessage(e.message)
      },
    })
  }, [onLevel])

  const onTap = () => {
    if (state === 'connecting' || state === 'listening' || state === 'speaking') { session.current?.stop(); return }
    if (state === 'ending') return
    const code = readCode()
    if (!code) { setMessage(null); setAskCode(true); return }
    begin(code)
  }

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault()
    const c = codeDraft.trim()
    if (!c) return
    saveCode(c)
    begin(c)
  }

  // The name shows for a few seconds so you can see what the orb is, then steps aside.
  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 7000)
    return () => clearTimeout(t)
  }, [])

  // Close the microphone if the page is closed or this component goes away.
  useEffect(() => {
    const stop = () => session.current?.stop()
    window.addEventListener('pagehide', stop)
    return () => { window.removeEventListener('pagehide', stop); stop() }
  }, [])

  const active = state === 'connecting' || state === 'listening' || state === 'speaking' || state === 'ending'
  const label = active ? 'Stop talking to Tranquora Coach' : 'Talk to Tranquora Coach'

  return (
    <div className={cn('fixed right-4 z-[58] lg:bottom-6 lg:left-3 lg:right-auto', store.editorId ? 'bottom-[92px]' : 'bottom-[172px]')}>
      <style>{CSS}</style>

      {(askCode || message) && (
        <div
          role={askCode ? 'dialog' : 'alert'}
          aria-label={askCode ? 'Access code' : undefined}
          className="mb-4 ml-auto w-[288px] max-w-[calc(100vw-32px)] rounded-card border border-line/50 bg-studio p-4 shadow-lg lg:ml-0"
        >
          {message && <p className="text-body">{message}</p>}
          {askCode ? (
            <form onSubmit={submitCode} className={message ? 'mt-3' : ''}>
              <label htmlFor="tq-code" className="text-label text-ink-muted">Access code for Tranquora Coach</label>
              <input
                id="tq-code"
                type="password"
                autoComplete="off"
                autoFocus
                value={codeDraft}
                onChange={e => setCodeDraft(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-input border border-line bg-night px-3 text-body text-ink"
              />
              <p className="mt-1.5 text-label font-normal text-ink-muted">
                {storageBlocked()
                  ? "This window blocks saved data (common in preview panes), so the code can't be kept here. Open the site in a normal Chrome tab and it will be remembered."
                  : 'You set this code when voice was set up. It stays on this device.'}
              </p>
              <div className="mt-3 flex gap-2">
                <Button type="submit" size="sm" disabled={!codeDraft.trim()}>Save and start</Button>
                <Button type="button" size="sm" variant="second" onClick={() => { setAskCode(false); setMessage(null) }}>Cancel</Button>
              </div>
            </form>
          ) : (
            <Button type="button" size="sm" variant="second" className="mt-3" onClick={() => setMessage(null)}>Close</Button>
          )}
        </div>
      )}

      <div className="group flex flex-row-reverse items-center gap-3 lg:flex-row">
        <button
          ref={orbRef}
          type="button"
          onClick={onTap}
          data-state={state}
          aria-label={label}
          title="Tranquora Coach"
          className="tq-orb shrink-0 rounded-pill"
        >
          <span aria-hidden className="tq-orb__glow" />
          <span aria-hidden className="tq-orb__body">
            <span className="tq-orb__core" />
            <span className="tq-orb__ring" />
          </span>
        </button>
        <p
          aria-hidden
          data-show={intro || active}
          className="pointer-events-none rounded-pill border border-line/40 bg-studio px-3 py-1 opacity-0 shadow-lg transition-opacity duration-500 group-focus-within:opacity-100 group-hover:opacity-100 data-[show=true]:opacity-100"
        >
          <span className="block text-label">Tranquora Coach</span>
          <span className="block text-label font-normal text-ink-muted">{STATUS[state]}</span>
        </p>
      </div>
      <span className="sr-only" role="status" aria-live="polite">{STATUS[state]}</span>
    </div>
  )
}
