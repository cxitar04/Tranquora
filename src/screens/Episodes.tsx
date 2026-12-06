import { useRef, useState } from 'react'
import { Check, FileText } from 'lucide-react'
import { useStore } from '@/lib/store'
import { SAMPLE_TRANSCRIPT } from '@/lib/demo'
import { TRANSCRIPT_LIMIT } from '@/lib/ai'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label, Textarea } from '@/components/ui/field'
import { Tag } from '@/components/ui/tag'
import { Loading, ShowLine } from '@/components/Shell'

/** Turns caption files (.srt, .vtt) into plain lines with [mm:ss] times. */
function tidyTranscript(raw: string): string {
  if (!/-->/.test(raw)) return raw
  const out: string[] = []
  let stamp: string | null = null
  for (const line of raw.replace(/\r/g, '').split('\n')) {
    const l = line.trim()
    if (!l || /^WEBVTT/i.test(l) || /^\d+$/.test(l)) continue
    const m = l.match(/^(\d{1,2}):(\d{2}):(\d{2})[.,]\d+\s*-->/) ?? l.match(/^(\d{2}):(\d{2})[.,]\d+\s*-->/)
    if (m) {
      const [h, mm, ss] = m.length === 4 ? [Number(m[1]), m[2], m[3]] : [0, m[1], m[2]]
      stamp = h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
      continue
    }
    out.push(stamp ? `[${stamp}] ${l}` : l)
    stamp = null
  }
  return out.join('\n')
}

export function EpisodesScreen() {
  const s = useStore()
  const file = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const text = s.episodeText
  const busy = s.aiBusy === 'episode'
  const tooLong = text.length > TRANSCRIPT_LIMIT
  const used = s.moments.filter(m => m.used).length

  if (!s.campaign) {
    return (
      <div className="mx-auto max-w-[720px]">
        <h1 className="font-display text-hero">Find moments in an episode</h1>
        <Card className="mt-6 p-6">
          <p>Set up your show first, so the moments fit your listeners.</p>
          <Button className="mt-4" onClick={() => s.go('campaign')}>Set up my show</Button>
        </Card>
      </div>
    )
  }

  const pick = async (f: File | undefined) => {
    if (!f) return
    setError(null)
    if (f.size > 5_000_000) { setError('That file is too big. Please pick a transcript text file.'); return }
    try { s.setEpisodeText(tidyTranscript(await f.text())) } catch { setError("I couldn't read that file. Try copying and pasting the text instead.") }
    if (file.current) file.current.value = ''
  }

  const find = async () => {
    setError(null)
    setError(await s.findEpisodeMoments(text))
  }

  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className="font-display text-hero">Find moments in an episode</h1>
      <div className="mt-2"><ShowLine /></div>
      <p className="mt-4 text-ink-muted">Paste a transcript or pick the file. I'll find 5 moments from your own words that would make good posts.</p>

      <Card className="mt-6 p-6 sm:p-8">
        <Label htmlFor="ep-text" hint="From Riverside: open your recording, export the transcript as a text file, then pick it below.">Episode transcript</Label>
        <Textarea id="ep-text" rows={8} value={text} onChange={e => { s.setEpisodeText(e.target.value); setError(null) }} placeholder="Paste your transcript here" aria-describedby="ep-note" />
        <p id="ep-note" className="mt-2 text-label font-normal text-ink-muted" aria-live="polite">
          {tooLong
            ? `That's a long one. I'll read the first ${TRANSCRIPT_LIMIT.toLocaleString()} characters, about 45 minutes of talking.`
            : text ? `${text.length.toLocaleString()} characters.` : ''}
          {' '}Your transcript stays on this page. Only the moments are saved.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={find} disabled={busy || !text.trim()}>{busy ? 'Thinking...' : 'Find 5 moments'}</Button>
          <input ref={file} id="ep-file" type="file" accept=".txt,.srt,.vtt,.md,text/plain" className="sr-only" onChange={e => pick(e.target.files?.[0])} />
          <Button variant="second" disabled={busy} onClick={() => file.current?.click()}><FileText aria-hidden className="h-4 w-4" />Pick a transcript file</Button>
          {s.campaign.isSample && (
            <Button variant="quiet" disabled={busy} onClick={() => { s.setEpisodeText(SAMPLE_TRANSCRIPT); setError(null) }}>Use Katrina's sample transcript</Button>
          )}
        </div>
        {error && <p role="alert" className="mt-3">{error}</p>}
      </Card>

      {busy ? (
        <Loading text="Thinking... Claude is reading your episode." />
      ) : s.moments.length > 0 && (
        <section aria-labelledby="moments-title" className="mt-10">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="moments-title" className="font-display text-title">{s.moments.length} moments to share</h2>
            {s.momentsFrom === 'sample' && <Tag>Sample moments</Tag>}
          </div>
          <p className="mt-1 text-label font-normal text-ink-muted">Each quote is your own words from the transcript. Check the time before you cut the clip.</p>
          <ul className="mt-6 space-y-6">
            {s.moments.map(m => (
              <li key={m.id}>
                <Card className={m.used ? 'border border-ink p-6 sm:p-8' : 'p-6 sm:p-8'}>
                  {m.time && <p className="text-label uppercase tracking-[0.16em] text-ink-muted">At {m.time}</p>}
                  <h3 className="mt-1 font-display text-heading">{m.hook}</h3>
                  <blockquote className="mt-3 border-l-2 border-line/60 pl-4 text-ink-muted">"{m.quote}"</blockquote>
                  <p className="mt-3">{m.why}</p>
                  {m.used ? (
                    <p className="mt-4 inline-flex items-center gap-2 font-semibold"><Check aria-hidden className="h-4 w-4" />Added to your ideas</p>
                  ) : (
                    <Button className="mt-4" variant="second" onClick={() => s.addMoment(m.id)}>Use this moment</Button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
          {used > 0 && <Button className="mt-6" onClick={() => s.go('ideas')}>See my ideas</Button>}
        </section>
      )}
    </div>
  )
}
