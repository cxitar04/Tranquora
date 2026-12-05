import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useStore, type FieldTip } from '@/lib/store'
import { GOALS, PLATFORMS, WEEKDAYS, type Campaign } from '@/lib/types'
import { addDaysKey } from '@/lib/dates'
import { healthWordIn } from '@/lib/safety'
import { postsPerWeekFromHours } from '@/lib/schedule'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FieldError, Input, Label, Textarea } from '@/components/ui/field'
import { Pill } from '@/components/ui/pill'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Tag } from '@/components/ui/tag'

function Section({ n, title, tip, children }: { n: number; title: string; tip: Exclude<FieldTip, null>; children: ReactNode }) {
  const { setFieldTip } = useStore()
  return (
    <Card onFocusCapture={() => setFieldTip(tip)} onPointerDownCapture={() => setFieldTip(tip)} className="p-6 sm:p-8">
      <fieldset>
        <legend className="flex items-center gap-3">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-pill border-2 border-line text-label font-bold">{n}</span>
          <span className="font-display text-heading">{title}</span>
        </legend>
        <div className="mt-4 space-y-4">{children}</div>
      </fieldset>
    </Card>
  )
}


export function PlanSize({ hours, override, onReset }: { hours: number; override?: number | null; onReset?: () => void }) {
  const n = override ?? postsPerWeekFromHours(hours)
  return (
    <Card className="border-line" aria-live="polite">
      <p className="text-label uppercase tracking-[0.16em] text-ink-muted">Plan size</p>
      <p className="mt-1 font-display text-heading">{n} {n === 1 ? 'post' : 'posts'} a week</p>
      {override ? (
        <>
          <p className="mt-1 text-ink-muted">You chose a lighter plan of {n} {n === 1 ? 'post' : 'posts'} a week.</p>
          {onReset && <button type="button" onClick={onReset} className="mt-2 min-h-[44px] text-left text-label underline underline-offset-4">Go back to {postsPerWeekFromHours(hours)} a week</button>}
        </>
      ) : (
        <p className="mt-1 text-ink-muted">About {n} {n === 1 ? 'post' : 'posts'} a week fits your {hours} {hours === 1 ? 'hour' : 'hours'}.</p>
      )}
    </Card>
  )
}

export function CampaignScreen() {
  const { draft, setDraft, draftErrors, setDraftErrors, saveCampaign, fillSample, campaign, setFieldTip } = useStore()
  const [manualHealth, setManualHealth] = useState(false)
  const [endTouched, setEndTouched] = useState(false)
  const set = <K extends keyof Campaign>(k: K, v: Campaign[K]) => setDraft(d => ({ ...d, [k]: v }))
  const healthWord = healthWordIn(`${draft.topic} ${draft.showName}`)
  const autoOn = useRef(false)

  useEffect(() => () => setFieldTip(null), [setFieldTip])

  useEffect(() => {
    if (!manualHealth && healthWord && !draft.isHealth) { autoOn.current = true; setDraft(d => ({ ...d, isHealth: true })) }
  }, [healthWord, manualHealth, draft.isHealth, setDraft])

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-hero">Set up your show</h1>
          <p className="mt-1 text-ink-muted">5 short questions. You can change any answer later.</p>
          {campaign?.isSample && draft.isSample && <div className="mt-2 flex items-center gap-2 text-label uppercase tracking-[0.16em] text-ink-muted"><span className="text-ink">{draft.showName}</span><Tag>Sample plan</Tag></div>}
        </div>
        <Button variant="second" onClick={() => { fillSample(); setManualHealth(false); setEndTouched(false) }}>Fill with Katrina's sample answers</Button>
      </div>

      <form
        noValidate
        onSubmit={e => { e.preventDefault(); saveCampaign() }}
        className="mt-10 grid gap-8 xl:grid-cols-[minmax(0,1fr)_260px]"
      >
        <div className="space-y-8">
          <Section n={1} title="Show" tip="show">
            <div>
              <Label htmlFor="f-show">Show name (required)</Label>
              <Input id="f-show" value={draft.showName} aria-invalid={!!draftErrors.showName} aria-describedby="e-show"
                onChange={e => { set('showName', e.target.value); setDraftErrors(x => ({ ...x, showName: undefined })) }} placeholder="Regulated Resilience" />
              <FieldError id="e-show">{draftErrors.showName}</FieldError>
            </div>
            <div>
              <Label htmlFor="f-topic">Your topic in a few words (required)</Label>
              <Input id="f-topic" value={draft.topic} aria-invalid={!!draftErrors.topic} aria-describedby="e-topic"
                onChange={e => { set('topic', e.target.value); setDraftErrors(x => ({ ...x, topic: undefined })) }} placeholder="Breathwork and stress recovery" />
              <FieldError id="e-topic">{draftErrors.topic}</FieldError>
            </div>
          </Section>

          <Section n={2} title="Listeners" tip="listeners">
            <div>
              <Label htmlFor="f-listener" hint="Who is your 1 ideal listener, and what do they struggle with?">Your listener</Label>
              <Textarea id="f-listener" rows={3} value={draft.listener} onChange={e => set('listener', e.target.value)} placeholder="A busy nurse who can't switch off after a long shift." />
            </div>
          </Section>

          <Section n={3} title="Goal" tip="goal">
            <div role="radiogroup" aria-label="Pick 1 goal" className="flex flex-wrap gap-2">
              {GOALS.map(g => <Pill key={g} large role="radio" selected={draft.goal === g} onClick={() => set('goal', g)}>{g}</Pill>)}
            </div>
            <div>
              <Label htmlFor="f-number">What number would mean it worked?</Label>
              <Input id="f-number" value={draft.goalNumber} onChange={e => set('goalNumber', e.target.value)} placeholder="10 new followers in 30 days" />
            </div>
          </Section>

          <Section n={4} title="Dates" tip="dates">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="f-launch">Launch date</Label>
                <Input id="f-launch" type="date" value={draft.launchDate} onChange={e => set('launchDate', e.target.value)} />
              </div>
              <div>
                <Label htmlFor="f-start">Plan starts</Label>
                <Input id="f-start" type="date" value={draft.planStart} onChange={e => {
                  const v = e.target.value
                  setDraft(d => ({ ...d, planStart: v, planEnd: endTouched || !v ? d.planEnd : addDaysKey(v, 30) }))
                }} />
              </div>
              <div>
                <Label htmlFor="f-end">Plan ends</Label>
                <Input id="f-end" type="date" value={draft.planEnd} onChange={e => { setEndTouched(true); set('planEnd', e.target.value) }} />
              </div>
            </div>
            <div>
              <p className="mb-2 text-label" id="l-release">Release day</p>
              <div role="radiogroup" aria-labelledby="l-release" className="flex flex-wrap gap-2">
                {WEEKDAYS.map(d => <Pill key={d} role="radio" selected={draft.releaseDay === d} onClick={() => set('releaseDay', d)}>{d}</Pill>)}
              </div>
            </div>
          </Section>

          <Section n={5} title="Hours and places" tip="hours">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-label">Hours a week for promotion</p>
                <p className="font-semibold">{draft.hoursPerWeek} {draft.hoursPerWeek === 1 ? 'hour' : 'hours'}</p>
              </div>
              <Slider value={draft.hoursPerWeek} min={1} max={10} label="Hours a week for promotion" onChange={v => set('hoursPerWeek', v)} />
              <div className="flex justify-between text-label font-normal text-ink-muted" aria-hidden><span>1</span><span>10</span></div>
            </div>
            <div>
              <p className="mb-2 text-label" id="l-places">Where you post</p>
              <div role="group" aria-labelledby="l-places" className="flex flex-wrap gap-2">
                {PLATFORMS.map(p => (
                  <Pill key={p} selected={draft.platforms.includes(p)} onClick={() => set('platforms', draft.platforms.includes(p) ? draft.platforms.filter(x => x !== p) : [...draft.platforms, p])}>{p}</Pill>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-label">3 words for how you want to sound</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {[0, 1, 2].map(i => (
                  <Input key={i} aria-label={`Word ${i + 1}`} value={draft.voiceWords[i]} placeholder={['warm', 'clear', 'honest'][i]}
                    onChange={e => { const w = [...draft.voiceWords] as Campaign['voiceWords']; w[i] = e.target.value; set('voiceWords', w) }} />
                ))}
              </div>
            </div>
          </Section>

          <Card className="p-6 sm:p-8">
            <Switch id="f-health" label="Health or wellness show" checked={draft.isHealth} onCheckedChange={v => { setManualHealth(true); set('isHealth', v) }} />
            {draft.isHealth && healthWord && !manualHealth && (
              <p className="mt-1 text-ink-muted">Turned on because your topic mentions "{healthWord}". I'll add a safety check to your posts.</p>
            )}
            {draft.isHealth && (manualHealth || !healthWord) && (
              <p className="mt-1 text-ink-muted">I'll add a safety check to your posts.</p>
            )}
          </Card>

          <div className="xl:hidden"><PlanSize hours={draft.hoursPerWeek} override={draft.postsPerWeek} onReset={() => set('postsPerWeek', null)} /></div>

          <Button type="submit">Save and find ideas</Button>
        </div>

        <div className="hidden xl:block">
          <div className="sticky top-[96px]"><PlanSize hours={draft.hoursPerWeek} override={draft.postsPerWeek} onReset={() => set('postsPerWeek', null)} /></div>
        </div>
      </form>
    </div>
  )
}
