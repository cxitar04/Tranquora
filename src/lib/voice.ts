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
