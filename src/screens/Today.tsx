import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { PLATFORM_URL, postIt } from '@/lib/share'
import { useStore, useTodayInfo } from '@/lib/store'
import type { Post } from '@/lib/types'
import { STATUS_LABEL } from '@/lib/types'
import { addDaysKey, fromKey, longDate, shortDate, timeLabel, todayKey } from '@/lib/dates'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tag } from '@/components/ui/tag'
import { ShowLine } from '@/components/Shell'
import { format } from 'date-fns'

function dayWord(k: string) {
  const t = todayKey()
  if (k === t) return 'Today'
  if (k === addDaysKey(t, 1)) return 'Tomorrow'
  return format(fromKey(k), 'EEEE')
}

function TaskCard({ post, label }: { post: Post; label: 'To post' | 'Next up' }) {
  const { markPosted, openEditor, movePost, checkMove, campaign, showToast } = useStore()
  const [moving, setMoving] = useState(false)
  const days = Array.from({ length: 14 }, (_, i) => addDaysKey(post.date, i + 1)).filter(d => !checkMove(post.id, d)).slice(0, 7)
  const when = label === 'To post' ? `Today at ${timeLabel(post.time)}` : `${shortDate(post.date)} at ${timeLabel(post.time)}`
  const preview = `${post.hook} ${post.caption}`

  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-center gap-2">
        <Tag>{label}</Tag>
        {label === 'Next up' && <span className="text-label uppercase tracking-[0.16em] text-ink-muted">{shortDate(post.date)}</span>}
        {post.status === 'draft' && <Tag>Draft</Tag>}
      </div>
      <h2 className="mt-3 font-display text-title">{post.title}</h2>
      <p className="mt-1 text-ink-muted">{post.platform}. {when}.</p>

      <dl className="mt-4 space-y-3">
        <div>
          <dt className="text-label uppercase tracking-[0.16em] text-ink-muted">Clip</dt>
          <dd className="flex flex-wrap items-center gap-2 font-semibold">{post.clipName}{post.clipIsSample && <Tag>Sample clip</Tag>}</dd>
        </div>
        <div>
          <dt className="text-label uppercase tracking-[0.16em] text-ink-muted">Caption</dt>
          <dd className="line-clamp-3">{preview}</dd>
        </div>
        <div>
          <dt className="text-label uppercase tracking-[0.16em] text-ink-muted">Why this matters</dt>
          <dd>{post.whyMatters}</dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-wrap gap-3">
        {post.status === 'draft' ? (
          <Button onClick={() => openEditor(post.id)}>Open and approve</Button>
        ) : label === 'To post' ? (
          <>
            {PLATFORM_URL[post.platform] && (
              <Button onClick={async () => {
                const r = postIt(post, !!campaign?.isHealth)
                showToast((await r.copied) ? `Caption copied. Paste it in ${post.platform}, then come back and mark it as posted.` : `${post.platform} is open. Open the post here to copy your caption.`)
              }}>Post it on {post.platform}</Button>
            )}
            <Button variant={PLATFORM_URL[post.platform] ? 'second' : 'main'} onClick={() => markPosted(post.id)}>Mark as posted</Button>
          </>
        ) : (
          <Button onClick={() => openEditor(post.id)}>Open the post</Button>
        )}
        <Button variant="second" aria-expanded={moving} onClick={() => setMoving(m => !m)}>Move to another day</Button>
        {post.status !== 'draft' && <Button variant="quiet" onClick={() => openEditor(post.id)}>Open the post</Button>}
      </div>

      <AnimatePresence initial={false}>
        {moving && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.32 }} className="mt-4">
            <p className="text-label uppercase tracking-[0.16em] text-ink-muted">Pick a new day</p>
            <p className="mt-1 text-label font-normal text-ink-muted">These days fit your plan: 1 post per platform a day, your weekly limit, and 1 rest day.</p>
            {days.length === 0 && <p className="mt-2">No open days in the next 2 weeks. Open the calendar to make room.</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {days.map(d => (
                <button
                  key={d}
                  onClick={() => { movePost(post.id, d); setMoving(false) }}
                  className="min-h-[44px] rounded-pill border-2 border-line px-4 font-semibold hover:bg-night/40"
                >
                  {format(fromKey(d), 'EEE, MMM d')}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}

export function TodayScreen() {
  const { go } = useStore()
  const t = useTodayInfo()

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="text-ink-muted">{longDate(t.today)}</p>
      <h1 className="mt-1 font-display text-hero">What to do today</h1>
      <div className="mt-2"><ShowLine /></div>

      <div className="mt-6 space-y-8">
        {!t.hasPlan && (
          <Card className="p-6 sm:p-10">
            <h2 className="font-display text-title">Let's plan your first week</h2>
            <p className="mt-2 max-w-[48ch] text-ink-muted">Answer 5 short questions and I'll build a small, calm plan around your week.</p>
            <Button className="mt-6" onClick={() => go('campaign')}>Set up my show</Button>
          </Card>
        )}

        {t.hasPlan && t.task && (
          <>
            <TaskCard post={t.task} label="To post" />
            {t.comingUp && (
              <p className="text-ink-muted">Coming up: <span className="text-ink">{t.comingUp.title}</span>, {dayWord(t.comingUp.date)}</p>
            )}
          </>
        )}

        {t.hasPlan && !t.task && (
          <>
            {t.caughtUp && (
              <Card className="flex items-center gap-3">
                <CheckCircle2 aria-hidden className="h-6 w-6 shrink-0" />
                <p><span className="font-semibold">You're all caught up for today.</span> Every post for today is marked as posted.</p>
              </Card>
            )}
            {t.nextUp ? (
              <>
                <TaskCard post={t.nextUp} label="Next up" />
                {t.comingUp && <p className="text-ink-muted">After that: <span className="text-ink">{t.comingUp.title}</span>, {shortDate(t.comingUp.date)}</p>}
              </>
            ) : (
              <Card className="p-6">
                <h2 className="font-display text-heading">No posts on your calendar yet</h2>
                <p className="mt-1 text-ink-muted">Pick a few ideas and I'll draft your first posts.</p>
                <Button className="mt-4" onClick={() => go('ideas')}>Pick ideas</Button>
              </Card>
            )}
          </>
        )}

        {t.hasPlan && t.todays.some(p => p.status === 'posted') && t.task && (
          <p className="text-label font-normal text-ink-muted">
            Already done today: {t.todays.filter(p => p.status === 'posted').map(p => `${p.title} (${STATUS_LABEL[p.status]})`).join(', ')}
          </p>
        )}
      </div>
    </div>
  )
}
