/* Tranquora Coach: the voice connection.
   The browser talks to GPT-Live over WebRTC. Your own server (api/session.js) starts the session,
   so the OpenAI key never reaches the browser. This file only reads the plan; it never changes it.
   Docs: https://developers.openai.com/api/docs/guides/voice-webrtc */
import type { Campaign, Post } from './types'
import { brief } from './ai'
import { addDaysKey, longDate, shortDate, sortPosts, timeLabel } from './dates'

export type VoiceState = 'idle' | 'connecting' | 'listening' | 'speaking' | 'ending' | 'error'

export type ProblemKind = 'access' | 'setup' | 'mic' | 'secure' | 'network' | 'busy' | 'other'

export class VoiceError extends Error {
  kind: ProblemKind
  constructor(kind: ProblemKind, message: string) {
    super(message)
    this.kind = kind
  }
}

/* ---------- What the coach is told about your plan ---------- */

const tidy = (v: unknown, max: number) => String(v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max)

function line(p: Post) {
  return `${timeLabel(p.time)} on ${p.platform}: "${tidy(p.title, 90)}" (${p.status})`
}

export interface PlanSnapshot {
  campaign: Campaign | null
  posts: Post[]
  today: string
  todays: Post[]
  nextUp: Post | null
  caughtUp: boolean
}

/** Plain-text summary of the plan and calendar. Sent once when you tap the orb. */
export function buildCoachContext(s: PlanSnapshot): string {
  const out: string[] = [`Today is ${longDate(s.today)}.`]
  if (!s.campaign) {
    out.push('There is no plan yet. The user has not set up their show.')
    return out.join('\n')
  }
  out.push(brief(s.campaign))

  if (s.todays.length === 0) {
    out.push('Posts due today: none. Nothing is on the calendar for today.')
  } else {
    out.push(`Posts due today (${s.todays.length}):`)
    for (const p of s.todays) {
      out.push(`- ${line(p)}. Hook: "${tidy(p.hook, 140)}". Why it matters: ${tidy(p.whyMatters, 160)}`)
    }
    if (s.caughtUp) out.push('Everything due today is already marked as posted.')
  }

  if (s.nextUp) out.push(`Next up: ${shortDate(s.nextUp.date)}, ${line(s.nextUp)}.`)

  const weekEnd = addDaysKey(s.today, 7)
  const week = s.posts
    .filter(p => p.date > s.today && p.date <= weekEnd && p.status !== 'posted')
    .sort(sortPosts)
    .slice(0, 8)
  if (week.length) {
    out.push('Coming up in the next 7 days:')
    for (const p of week) out.push(`- ${shortDate(p.date)}, ${line(p)}`)
  }

  const drafts = s.posts.filter(p => p.status === 'draft').length
  if (drafts) out.push(`Drafts still waiting for approval: ${drafts}.`)

  return out.join('\n').slice(0, 6000)
}

/* ---------- The live connection ---------- */

export interface StartOptions {
  context: string
  accessCode: string
  maxSeconds?: number
  onState: (s: VoiceState) => void
  onLevel: (mic: number, remote: number) => void
  onProblem: (e: VoiceError) => void
}

export interface VoiceSession {
  stop: () => void
}

function meter(an: AnalyserNode) {
  const buf = new Uint8Array(an.fftSize)
  return () => {
    an.getByteTimeDomainData(buf)
    let sum = 0
    for (let i = 0; i < buf.length; i++) {
      const v = (buf[i] - 128) / 128
      sum += v * v
    }
    return Math.min(1, Math.sqrt(sum / buf.length) * 4)
  }
}

async function problemFrom(res: Response): Promise<VoiceError> {
  let msg = ''
  try {
    const body = (await res.json()) as { error?: string; detail?: string }
    msg = [body.error, body.detail].filter(Boolean).join(' ')
  } catch { /* no readable message */ }
  if (res.status === 401) return new VoiceError('access', "That access code didn't match. Try it again.")
  if (res.status === 503) return new VoiceError('setup', msg || "Voice isn't set up on this site yet.")
  if (res.status === 429) return new VoiceError('busy', 'That was a lot of starts in a short time. Wait a few minutes and try again.')
  return new VoiceError('other', msg || 'The voice session could not start. Try again in a moment.')
}

export async function startVoice(o: StartOptions): Promise<VoiceSession> {
  const maxMs = (o.maxSeconds ?? 300) * 1000
  let state: VoiceState = 'idle'
  let done = false
  let ready = false
  let pc: RTCPeerConnection | undefined
  let dc: RTCDataChannel | undefined
  let mic: MediaStream | undefined
  let ctx: AudioContext | undefined
  let raf = 0
  let capTimer: ReturnType<typeof setTimeout> | undefined
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  const audio = new Audio()
  audio.autoplay = true

  const set = (s: VoiceState) => {
    if (s === state) return
    state = s
    o.onState(s)
  }

  const cleanup = (final: VoiceState) => {
    if (done) return
    done = true
    clearTimeout(capTimer)
    clearTimeout(closeTimer)
    cancelAnimationFrame(raf)
    mic?.getTracks().forEach(t => t.stop())
    try { dc?.close() } catch { /* already closed */ }
    try { pc?.close() } catch { /* already closed */ }
    audio.pause()
    audio.srcObject = null
    ctx?.close().catch(() => {})
    o.onLevel(0, 0)
    set(final)
  }

  const fail = (e: VoiceError) => {
    if (done) return
    o.onProblem(e)
    cleanup('error')
  }

  const stop = () => {
    if (done) return
    if (ready && dc && dc.readyState === 'open') {
      set('ending')
      try { dc.send(JSON.stringify({ type: 'session.close' })) } catch { cleanup('idle'); return }
      // Wait for the final event so usage is counted. Give up after a few seconds.
      closeTimer = setTimeout(() => cleanup('idle'), 8000)
    } else {
      cleanup('idle')
    }
  }

  set('connecting')

  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === 'undefined') {
      throw new VoiceError('secure', 'Voice needs a secure (https) page and a browser that supports microphones.')
    }

    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch (e) {
      const name = (e as { name?: string })?.name
      throw new VoiceError('mic', name === 'NotFoundError'
        ? "I can't find a microphone on this device."
        : 'I need your microphone. Allow it in your browser, then tap me again.')
    }
    if (done) { mic.getTracks().forEach(t => t.stop()); return { stop } }

    const connection = new RTCPeerConnection()
    pc = connection

    ctx = new AudioContext()
    const micAnalyser = ctx.createAnalyser()
    micAnalyser.fftSize = 512
    ctx.createMediaStreamSource(mic).connect(micAnalyser)
    const micLevel = meter(micAnalyser)
    let remoteLevel = () => 0

    connection.addEventListener('track', ev => {
      const stream = new MediaStream([ev.track])
      audio.srcObject = stream
      audio.play().catch(() => fail(new VoiceError('other', "Your browser blocked the sound. Tap me again to hear the coach.")))
      if (ctx) {
        const an = ctx.createAnalyser()
        an.fftSize = 512
        ctx.createMediaStreamSource(stream).connect(an)
        remoteLevel = meter(an)
      }
    })
    for (const track of mic.getAudioTracks()) connection.addTrack(track, mic)

    connection.addEventListener('connectionstatechange', () => {
      if (!ready || done) return
      if (connection.connectionState === 'failed' || connection.connectionState === 'closed') {
        fail(new VoiceError('network', 'The connection dropped. Tap me to start again.'))
      }
    })

    // Create the event channel before the offer, as the GPT-Live guide says.
    dc = connection.createDataChannel('oai-events')
    dc.addEventListener('message', ev => {
      let event: { type?: string; usage?: unknown; session?: { id?: string } }
      try { event = JSON.parse(String(ev.data)) } catch { return }
      if (event.type === 'session.started') {
        ready = true
        set('listening')
      } else if (event.type === 'session.closed') {
        console.debug('Tranquora Coach: final session usage', event.usage)
        cleanup('idle')
      } else {
        console.debug('Tranquora Coach event', event.type)
      }
    })
    dc.addEventListener('close', () => {
      if (!done && !ready) fail(new VoiceError('network', 'The connection closed before the coach was ready.'))
    })

    const offer = await connection.createOffer()
    await connection.setLocalDescription(offer)
    if (connection.iceGatheringState !== 'complete') {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          connection.removeEventListener('icegatheringstatechange', onState)
          reject(new VoiceError('network', 'The connection took too long to set up.'))
        }, 10000)
        function onState() {
          if (connection.iceGatheringState !== 'complete') return
          clearTimeout(timeout)
          connection.removeEventListener('icegatheringstatechange', onState)
          resolve()
        }
        connection.addEventListener('icegatheringstatechange', onState)
        onState()
      })
    }
    if (done) return { stop }

    const sdp = connection.localDescription?.sdp
    if (!sdp) throw new VoiceError('other', 'The browser could not prepare the voice connection.')

    let res: Response
    try {
      res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-access-code': o.accessCode },
        body: JSON.stringify({ sdp, context: o.context }),
      })
    } catch {
      throw new VoiceError('network', "I couldn't reach the voice server. Check your connection and try again.")
    }
    if (!res.ok) throw await problemFrom(res)
    const data = (await res.json()) as { transport?: { sdp?: string } }
    const answer = data.transport?.sdp
    if (!answer) throw new VoiceError('other', 'The voice server sent back something unexpected.')
    if (done) return { stop }
    await connection.setRemoteDescription({ type: 'answer', sdp: answer })
    // The HTTP request started the session. Nothing else to send; wait for session.started.

    capTimer = setTimeout(stop, maxMs)

    let lastLoud = 0
    const tick = (t: number) => {
      if (done) return
      const m = micLevel()
      const r = remoteLevel()
      o.onLevel(m, r)
      if (ready && state !== 'ending') {
        if (r > 0.06) { lastLoud = t; set('speaking') }
        else if (state === 'speaking' && t - lastLoud > 700) set('listening')
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  } catch (e) {
    fail(e instanceof VoiceError ? e : new VoiceError('other', e instanceof Error ? e.message : 'Something went wrong starting the voice session.'))
  }

  return { stop }
}
