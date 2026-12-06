import { useState } from 'react'
import { ExternalLink, Info, Search } from 'lucide-react'
import { useStore } from '@/lib/store'
import type { Idea } from '@/lib/types'
import { monthDay } from '@/lib/dates'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Tag } from '@/components/ui/tag'
import { Input, Label } from '@/components/ui/field'
import { Loading, ShowLine } from '@/components/Shell'

const LABELS = {
  search: { label: 'Ideas from recent sources', note: "These come from what people are publishing about your topic now. That shows what people are talking about, not what's proven to work." },
  general: { label: 'General ideas', note: "Live search isn't on, so these come from AI and have no sources." },
  sample: { label: 'Sample ideas', note: 'These are sample ideas for the demo, so they have no sources.' },
  claude: { label: 'Ideas from Claude', note: 'These have no sources. Check any facts before you post.' },
  episode: { label: 'Ideas from your episode', note: 'These come from your own words on the show.' },
}

function IdeaCard({ idea, disabled }: { idea: Idea; disabled: boolean }) {
  const { toggleIdea } = useStore()
  return (
    <Card className={idea.selected ? 'border border-ink p-6 sm:p-8' : 'p-6 sm:p-8'}>
      <h2 className="font-display text-heading">{idea.title}</h2>
      <dl className="mt-3 space-y-3">
        <div>
          <dt className="text-label uppercase tracking-[0.16em] text-ink-muted">Why now</dt>
          <dd>{idea.whyNow}</dd>
        </div>
        <div>
          <dt className="text-label uppercase tracking-[0.16em] text-ink-muted">Your angle</dt>
          <dd>{idea.angle}</dd>
        </div>
      </dl>
      {idea.origin === 'episode' && (
        <p className="mt-3 text-label font-normal text-ink-muted">From your episode{idea.time ? `, at ${idea.time}` : ''}</p>
      )}
      {idea.sourceName && (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-label font-normal text-ink-muted">
          {idea.sourceUrl ? (
            <a href={idea.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-ink underline underline-offset-4">
              {idea.sourceName}<ExternalLink aria-hidden className="h-3.5 w-3.5" /><span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : <span className="font-semibold text-ink">{idea.sourceName}</span>}
          <span>{idea.publishedAt ? `Published ${monthDay(idea.publishedAt)}` : 'Date not listed'}</span>
        </p>
      )}
      <Checkbox id={`use-${idea.id}`} className="mt-3" checked={idea.selected} disabled={disabled} onCheckedChange={() => toggleIdea(idea.id)}>
        Use this idea
      </Checkbox>
    </Card>
  )
}

export function IdeasScreen() {
  const { ideas, ideaOrigin, ideaTopic, ideasTopicBusy, ideasLoading, findNewIdeas, addToCalendar, getFreshIdeas, aiBusy, campaign, go } = useStore()
  const [topic, setTopic] = useState('')
  const busy = ideasLoading || !!aiBusy
  const count = ideas.filter(i => i.selected).length
  const meta = ideaOrigin === 'claude' && ideaTopic
    ? { label: `Ideas about "${ideaTopic}"`, note: "Claude can't see what's trending online, so these have no sources. Check any facts before you post." }
    : LABELS[ideaOrigin]

  if (!campaign) {
    return (
      <div className="mx-auto max-w-[720px]">
        <h1 className="font-display text-hero">Ideas for your show</h1>
        <Card className="mt-6 p-6">
          <p>Set up your show first, and I'll find ideas that fit it.</p>
          <Button className="mt-4" onClick={() => go('campaign')}>Set up my show</Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className="font-display text-hero">{ideas.length || 5} ideas for this week</h1>
      <div className="mt-2"><ShowLine /></div>

      <form className="mt-6 rounded-card border border-line/40 p-5" onSubmit={e => { e.preventDefault(); if (topic.trim() && !busy) getFreshIdeas(topic) }}>
        <Label htmlFor="idea-topic" hint="Type a topic, like box breathing or holiday stress. Claude suggests 5 post ideas about it.">Ideas about a topic</Label>
        <div className="mt-1 flex flex-wrap gap-3">
          <Input id="idea-topic" className="min-w-0 flex-1 basis-[220px]" maxLength={80} value={topic} onChange={e => setTopic(e.target.value)} placeholder="box breathing" />
          <Button type="submit" variant="second" disabled={!topic.trim() || busy}><Search aria-hidden className="h-4 w-4" />{aiBusy === 'ideas' && ideasTopicBusy ? 'Thinking...' : 'Get ideas'}</Button>
        </div>
      </form>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Tag>{meta.label}</Tag>
        <p className="flex items-start gap-2 text-label font-normal text-ink-muted"><Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />{meta.note}</p>
      </div>

      {aiBusy === 'ideas' ? (
        <Loading text={ideasTopicBusy ? `Thinking... Claude is finding ideas about "${ideasTopicBusy}".` : 'Thinking... Claude is finding fresh ideas for your show.'} />
      ) : ideasLoading ? (
        <Loading text="Finding ideas for your show..." />
      ) : ideas.length === 0 ? (
        <Card className="mt-6 p-6">
          <p>No ideas yet.</p>
          <Button className="mt-4" variant="second" onClick={findNewIdeas}>Find new ideas</Button>
        </Card>
      ) : (
        <div className="mt-6 space-y-8">
          {ideas.map(i => <IdeaCard key={i.id} idea={i} disabled={!i.selected && count >= 3} />)}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button disabled={count < 1 || count > 3 || busy} onClick={addToCalendar}>{aiBusy === 'calendar' ? 'Thinking...' : 'Add to my calendar'}</Button>
        <Button variant="second" disabled={busy} onClick={() => getFreshIdeas()}>{aiBusy === 'ideas' ? 'Thinking...' : 'Get fresh ideas'}</Button>
        <Button variant="second" disabled={busy} onClick={findNewIdeas}>Find new ideas</Button>
        <p className="text-label font-normal text-ink-muted" aria-live="polite">
          {aiBusy === 'calendar' ? 'Thinking... Claude is drafting your posts.' : count === 0 ? 'Tick 1 to 3 ideas.' : count === 3 ? '3 picked. That is the most for one week.' : `${count} picked.`}
        </p>
      </div>
    </div>
  )
}
