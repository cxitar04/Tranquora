/* Coach voice: reads text aloud with the browser's built-in speech. Nothing is recorded or sent anywhere. */
import { useEffect, useState } from 'react'

export const voiceSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

function pickVoice(): SpeechSynthesisVoice | null {
  const all = window.speechSynthesis.getVoices().filter(v => /^en(-|_|$)/i.test(v.lang))
  if (!all.length) return null
  const liked = [/natural/i, /samantha/i, /google us english/i, /aria/i, /jenny/i, /karen/i, /daniel/i]
  for (const r of liked) { const v = all.find(x => r.test(x.name)); if (v) return v }
  return all.find(v => /en-US/i.test(v.lang)) ?? all[0]
}

let current: string | null = null
const listeners = new Set<(id: string | null) => void>()
const announce = (id: string | null) => { current = id; listeners.forEach(f => f(id)) }

export function speak(id: string, text: string) {
  if (!voiceSupported()) return
  const s = window.speechSynthesis
  s.cancel()
  const u = new SpeechSynthesisUtterance(text.replace(/\s+/g, ' ').trim())
  const v = pickVoice()
  if (v) { u.voice = v; u.lang = v.lang } else u.lang = 'en-US'
  u.rate = 0.95
  u.onend = () => { if (current === id) announce(null) }
  u.onerror = () => { if (current === id) announce(null) }
  announce(id)
  s.speak(u)
}

export function stopSpeaking() {
  if (!voiceSupported()) return
  window.speechSynthesis.cancel()
  announce(null)
}

/** Which item is being read right now, or null. */
export function useSpeaking() {
  const [id, setId] = useState<string | null>(current)
  useEffect(() => { listeners.add(setId); return () => { listeners.delete(setId) } }, [])
  return id
}

/* ---------- Asking by voice ---------- */
type Dictation = {
  start(): Promise<unknown>
  stop(): Promise<unknown>
  onPartial(f: (e: { text: string }) => void): unknown
  onFinal(f: (e: { text: string }) => void): unknown
  onState(f: (e: { state: string; reason?: string }) => void): unknown
}
type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }

let dictation: Dictation | null = null
let dictationTried = false
let dictationRefused = false

/** Looks up the artifact's dictation once, so start() can run straight from a tap. */
export async function prepareListening(): Promise<void> {
  if (dictationTried) return
  dictationTried = true
  try {
    const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude
    dictation = (c?.use ? ((await c.use('dictation')) as Dictation | null) : null) ?? null
  } catch { dictation = null }
}

const nativeRec = (): (new () => Rec) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const canListen = () => (!!dictation && !dictationRefused) || !!nativeRec()

export interface ListenHandlers { onText(text: string): void; onDone(text: string): void; onError(msg: string): void }

const NO_MIC = "I couldn't use the microphone here. You can still type your question."

/** Starts listening. Call straight from a tap. Returns a function that stops and sends. */
export function startListening(h: ListenHandlers): () => void {
  let settled = ''
  let partial = ''
  let finished = false
  const full = () => `${settled} ${partial}`.replace(/\s+/g, ' ').trim()
  const offs: unknown[] = []
  const cleanup = () => offs.forEach(o => { if (typeof o === 'function') try { o() } catch { /* ignore */ } })
  const finish = () => { if (finished) return; finished = true; cleanup(); h.onDone(full()) }

  if (dictation && !dictationRefused) {
    const d = dictation
    let quiet: number | undefined
    const later = () => { window.clearTimeout(quiet); quiet = window.setTimeout(() => { d.stop().catch(() => {}) }, 2500) }
    offs.push(
      d.onPartial(({ text }) => { if (finished) return; partial = text; h.onText(full()); later() }),
      d.onFinal(({ text }) => { if (finished) return; settled = `${settled} ${text}`; partial = ''; h.onText(full()); later() }),
      d.onState(({ state }) => { if (state === 'idle') { window.clearTimeout(quiet); finish() } }),
    )
    d.start().catch((e: { code?: string }) => {
      if (e?.code === 'not_granted') dictationRefused = true
      finished = true; cleanup()
      h.onError(e?.code === 'dismissed' ? 'Tap the microphone again when you are ready.' : NO_MIC)
    })
    return () => { d.stop().catch(() => finish()) }
  }

  const R = nativeRec()
  if (!R) { h.onError(NO_MIC); return () => {} }
  const r = new R()
  r.lang = 'en-US'; r.interimResults = true; r.continuous = false
  r.onresult = e => {
    partial = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i]
      if (res.isFinal) settled = `${settled} ${res[0].transcript}`
      else partial += res[0].transcript
    }
    h.onText(full())
  }
  r.onerror = e => { finished = true; h.onError(e.error === 'no-speech' ? "I didn't hear anything. Tap the microphone and try again." : NO_MIC) }
  r.onend = () => finish()
  try { r.start() } catch { finished = true; h.onError(NO_MIC) }
  return () => { try { r.stop() } catch { finish() } }
}
