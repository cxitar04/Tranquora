import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Copy, ExternalLink, ShieldCheck, X } from 'lucide-react'
import { useStore } from '@/lib/store'
import { EDUCATION_LINE, PLATFORMS, STATUS_LABEL, type Platform, type Post } from '@/lib/types'
import { applyFix, findFlags, PLATFORM_LIMITS, type Flag } from '@/lib/safety'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import { Input, Label } from './ui/field'
import { Switch } from './ui/switch'
import { Tag } from './ui/tag'
import { cn } from '@/lib/utils'
import { ConfirmDialog } from './PlansMenu'
import { copyText, PLATFORM_URL, postIt } from '@/lib/share'

function useIsDesktop() {
  const q = '(min-width: 1024px)'
  const [v, setV] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q); const on = () => setV(m.matches)
    m.addEventListener('change', on); return () => m.removeEventListener('change', on)
  }, [])
  return v
}

const boxBase = 'w-full rounded-input border px-3 py-2.5 text-body whitespace-pre-wrap break-words'

/** Textarea with a backdrop that underlines flagged words. */
function HighlightField({ id, value, onChange, flags, rows, singleLine }: { id: string; value: string; onChange: (v: string) => void; flags: Flag[]; rows: number; singleLine?: boolean }) {
  const back = useRef<HTMLDivElement>(null)
  const parts: ReactNode[] = []
  let at = 0
  flags.forEach((f, i) => {
    parts.push(value.slice(at, f.start))
    parts.push(<mark key={i} className="flag-underline bg-transparent text-transparent">{value.slice(f.start, f.end)}</mark>)
    at = f.end
  })
  parts.push(value.slice(at) + '\n')
  return (
    <div className="relative">
      <div ref={back} aria-hidden className={cn(boxBase, 'pointer-events-none absolute inset-0 overflow-hidden border-transparent bg-night text-transparent')}>{parts}</div>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={e => onChange(singleLine ? e.target.value.replace(/\s*\n+\s*/g, ' ') : e.target.value)}
        onKeyDown={e => { if (singleLine && e.key === 'Enter') e.preventDefault() }}
        onScroll={e => { if (back.current) back.current.scrollTop = e.currentTarget.scrollTop }}
        aria-describedby={flags.length ? 'safety-box' : undefined}
        className={cn(boxBase, 'relative border-line bg-transparent text-ink min-h-[44px]', singleLine ? 'resize-none' : 'resize-y')}
      />
    </div>
  )
}

function charNote(platform: Platform, n: number) {
  const limit = PLATFORM_LIMITS[platform]
  if (!limit) return { text: `${n.toLocaleString()} characters. ${platform} has no set limit.`, warn: false }
  if (n > limit) return { text: `Over ${platform}'s ${limit.toLocaleString()} character limit by ${(n - limit).toLocaleString()}. Try a shorter caption.`, warn: true }
  if (n > limit * 0.9) return { text: `Getting close to ${platform}'s limit: ${n.toLocaleString()} of ${limit.toLocaleString()} characters.`, warn: true }
  return { text: `${n.toLocaleString()} of ${limit.toLocaleString()} characters for ${platform}.`, warn: false }
}

/** Only http(s) links open, so a pasted script link can't run. */
function safeLink(raw?: string): string | null {
  const v = (raw ?? '').trim()
  if (!v) return null
  try {
    const u = new URL(/^[a-z]+:/i.test(v) ? v : `https://${v}`)
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.') ? u.href : null
  } catch { return null }
}

function EditorBody({ post, onClose }: { post: Post; onClose: () => void }) {
  const { campaign, updatePost, approvePost, markPosted, deletePost, justApprovedId, checkMove } = useStore()
  const [askDelete, setAskDelete] = useState(false)
  const [copied, setCopied] = useState<null | 'ok' | 'fail'>(null)
  const copyTimer = useRef<number>()
  const flash = (v: 'ok' | 'fail') => {
    setCopied(v)
    window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopied(null), 4000)
  }
  const copyCaption = async () => flash((await copyText(full)) ? 'ok' : 'fail')
  const onPostIt = async () => { const r = postIt(post, health); flash((await r.copied) ? 'ok' : 'fail') }
  const [dateNote, setDateNote] = useState<string | null>(null)
  const health = !!campaign?.isHealth
  const [ticked, setTicked] = useState(false)
  const [openedApproved] = useState(post.status === 'approved')
  const prevStatus = useRef(post.status)
  useEffect(() => {
    if (prevStatus.current === 'approved' && post.status === 'draft') setTicked(false)
    prevStatus.current = post.status
  }, [post.status])

  const flags = health ? [...findFlags(post.hook, 'hook'), ...findFlags(post.caption, 'caption')] : []
  const set = (patch: Partial<Post>) => updatePost(post.id, patch)
  const full = [post.hook, post.caption, post.addEducationLine && health ? EDUCATION_LINE : '', post.cta, post.hashtags].filter(Boolean).join('\n\n')
  const count = charNote(post.platform, full.length)
  const clipHref = safeLink(post.clipUrl)
  const canApprove = ticked && flags.length === 0
  const platforms = Array.from(new Set([...(campaign?.platforms ?? []), post.platform, ...PLATFORMS]))

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-start justify-between gap-3 border-b border-line/25 p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2"><Tag>{STATUS_LABEL[post.status]}</Tag>{campaign?.isSample && <Tag>Sample plan</Tag>}</div>
          <h2 id="editor-title" className="mt-2 font-display text-title">{post.title}</h2>
        </div>
        <button onClick={onClose} aria-label="Close the post" className="grid h-11 w-11 shrink-0 place-items-center rounded-pill border-2 border-line"><X className="h-5 w-5" /></button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 pb-28 lg:pb-6">
        {openedApproved && post.status === 'draft' && (
          <p role="status" className="rounded-[12px] border border-line p-3">You changed this post, so it's back to Draft. Read it again, then approve.</p>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="e-platform">Platform</Label>
            <select id="e-platform" value={post.platform} onChange={e => set({ platform: e.target.value as Platform })}
              className="min-h-[44px] w-full rounded-input border border-line bg-night px-3 text-body text-ink">
              {platforms.map(p => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <Label htmlFor="e-date">Date</Label>
            <Input id="e-date" type="date" value={post.date} aria-describedby="e-date-note" onChange={e => {
              const v = e.target.value
              if (!v || v === post.date) return
              const why = checkMove(post.id, v)
              setDateNote(why)
              if (!why) set({ date: v })
            }} />
          </div>
          <div>
            <Label htmlFor="e-time">Time</Label>
            <Input id="e-time" type="time" value={post.time} onChange={e => e.target.value && set({ time: e.target.value })} />
          </div>
        </div>

        {dateNote && <p id="e-date-note" role="alert" className="-mt-2 text-label">{dateNote}</p>}

        <div>
          <Label htmlFor="e-clip">Clip name</Label>
          <Input id="e-clip" value={post.clipName} onChange={e => set({ clipName: e.target.value, clipIsSample: false })} />
          {post.clipIsSample && <div className="mt-2"><Tag>Sample clip</Tag></div>}
        </div>

        <div>
          <Label htmlFor="e-clip-url" hint="Optional. Paste a Riverside, Google Drive or Dropbox link to your recorded clip.">Clip link</Label>
          <Input id="e-clip-url" type="url" inputMode="url" placeholder="https://" value={post.clipUrl ?? ''} onChange={e => set({ clipUrl: e.target.value })} aria-describedby="e-clip-url-note" />
          {clipHref ? (
            <a href={clipHref} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-[44px] items-center gap-2 font-semibold underline underline-offset-4">
              Open clip<ExternalLink aria-hidden className="h-4 w-4" /><span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (post.clipUrl ?? '').trim() ? (
            <p id="e-clip-url-note" className="mt-2 text-label font-normal text-ink-muted">That doesn't look like a web link. It should start with https://</p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="e-hook" hint="1 line that makes people stop scrolling.">Hook</Label>
          <HighlightField id="e-hook" rows={1} singleLine value={post.hook} onChange={v => set({ hook: v })} flags={flags.filter(f => f.field === 'hook')} />
        </div>

        <div>
          <Label htmlFor="e-caption">Caption</Label>
          <HighlightField id="e-caption" rows={5} value={post.caption} onChange={v => set({ caption: v })} flags={flags.filter(f => f.field === 'caption')} />
          {health && post.addEducationLine && <p className="mt-1 text-label font-normal text-ink-muted">Added at the end: "{EDUCATION_LINE}"</p>}
        </div>

        {health && (
          <Switch id="e-edu" label="Add the education line" checked={post.addEducationLine} onCheckedChange={v => set({ addEducationLine: v })} />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="e-tags">Hashtags</Label>
            <Input id="e-tags" value={post.hashtags} onChange={e => set({ hashtags: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="e-cta">Call to action</Label>
            <Input id="e-cta" value={post.cta} onChange={e => set({ cta: e.target.value })} />
          </div>
        </div>

        <p aria-live="polite" className={cn('text-label', count.warn ? 'text-ink' : 'font-normal text-ink-muted')}>
          {count.warn && <span className="font-bold">Heads up: </span>}{count.text}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="second" onClick={copyCaption}>
            {copied === 'ok' ? <Check aria-hidden className="h-4 w-4" /> : <Copy aria-hidden className="h-4 w-4" />}Copy caption
          </Button>
          <p aria-live="polite" className="text-label font-normal text-ink-muted">
            {copied === 'ok' ? 'Copied. Paste it into ' + post.platform + '.' : copied === 'fail' ? "That didn't copy. Select the text and copy it yourself." : 'Copies the hook, caption, call to action and hashtags.'}
          </p>
        </div>

        {health && (
          <section id="safety-box" aria-labelledby="safety-title" className="rounded-card border border-line/40 p-5">
            <h3 id="safety-title" className="flex items-center gap-2 font-display text-heading"><ShieldCheck aria-hidden className="h-5 w-5" />Safety check</h3>
            {flags.length === 0 ? (
              <p className="mt-2">No risky words found in the hook or caption.</p>
            ) : (
              <>
                <p className="mt-2">{flags.length === 1 ? '1 word needs care.' : `${flags.length} words need care.`} They're underlined above.</p>
                <ul className="mt-3 space-y-3">
                  {flags.map((f, i) => (
                    <li key={`${f.field}-${f.start}-${i}`} className="rounded-[12px] bg-studio p-3">
                      <p className="text-label font-normal text-ink-muted">In the {f.field}</p>
                      <p><span className="flag-underline font-semibold">"{f.text}"</span> could read as a health claim.</p>
                      <p className="mt-1">Try: <span className="font-semibold">"{f.suggestion}"</span></p>
                      <Button size="sm" variant="second" className="mt-2" onClick={() => set({ [f.field]: applyFix(post[f.field], f) })}>Use this</Button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-3">Please remove anything that looks like a real patient or client story with personal details.</p>
            <p className="mt-3 text-label font-normal text-ink-muted">This is a wording check, not a medical or legal review.</p>
          </section>
        )}

        <section aria-label="Approve" className="rounded-card bg-studio p-4">
          {post.status === 'draft' ? (
            <>
              <div id="approve-box" tabIndex={-1} className="rounded-[8px]">
                <Checkbox id="e-approve" checked={ticked} onCheckedChange={setTicked}>
                  {health ? 'I read this post, and the health and science in it are accurate' : "I read this post and it's ready"}
                </Checkbox>
              </div>
              <Button className="mt-2" disabled={!canApprove} onClick={() => approvePost(post.id)}>Approve</Button>
              {!canApprove && (
                <p className="mt-2 text-label font-normal text-ink-muted">
                  {flags.length ? 'Fix the underlined words first.' : 'Tick the box to approve.'}
                </p>
              )}
            </>
          ) : post.status === 'approved' ? (
            <>
              <p className="font-semibold">{justApprovedId === post.id ? 'Approved. This is the version you read.' : 'Approved.'}</p>
              <p className="mt-1 text-ink-muted">Post it in {post.platform} yourself, then mark it here. Tranquora never posts for you.</p>
              <div className="mt-3 flex flex-wrap gap-3">
                {PLATFORM_URL[post.platform] && <Button onClick={onPostIt}>Post it on {post.platform}</Button>}
                <Button variant={PLATFORM_URL[post.platform] ? 'second' : 'main'} onClick={() => markPosted(post.id)}>Mark as posted</Button>
              </div>
              {PLATFORM_URL[post.platform] && <p className="mt-2 text-label font-normal text-ink-muted">"Post it" copies your caption and opens {post.platform} in a new tab. Paste it there.</p>}
            </>
          ) : (
            <p className="font-semibold">Posted. Nice work.</p>
          )}
        </section>

        <div className="border-t border-line/25 pt-4">
          <Button variant="quiet" onClick={() => setAskDelete(true)}>Delete post</Button>
        </div>
        <ConfirmDialog
          open={askDelete}
          title="Delete this post?"
          body="It comes off your calendar. You can undo this right after."
          confirm="Delete post"
          onCancel={() => setAskDelete(false)}
          onConfirm={() => { setAskDelete(false); deletePost(post.id) }}
        />
      </div>
    </div>
  )
}

export function PostEditor() {
  const { editorId, posts, closeEditor, coachCollapsed } = useStore()
  const desktop = useIsDesktop()
  const post = editorId ? posts.find(p => p.id === editorId) : null
  const panel = useRef<HTMLDivElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!post) return
    lastFocus.current = document.activeElement as HTMLElement
    const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('button, input, select, textarea')?.focus(), 50)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('[role=alertdialog]') && closeEditor()
    addEventListener('keydown', onKey)
    return () => { window.clearTimeout(t); removeEventListener('keydown', onKey); lastFocus.current?.focus?.() }
  }, [!!post, closeEditor]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {post && (
        <div className="fixed inset-0 z-[57] lg:top-[80px] lg:z-50" style={desktop ? { right: `calc(max(40px, (100vw - 1440px) / 2 + 40px) + ${coachCollapsed ? 84 : 400}px)` } : undefined}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.32 }} className="absolute inset-0 bg-night/70" onClick={closeEditor} aria-hidden />
          <motion.div
            ref={panel}
            role="dialog" aria-modal="true" aria-labelledby="editor-title"
            initial={desktop ? { x: '100%' } : { y: '100%' }}
            animate={desktop ? { x: 0 } : { y: 0 }}
            exit={desktop ? { x: '100%' } : { y: '100%' }}
            transition={{ duration: 0.32, ease: 'easeOut' }}
            className={cn(
              'absolute bg-night border-line',
              desktop ? 'inset-y-0 right-0 w-[560px] max-w-full border-x-2' : 'inset-x-0 bottom-0 h-[92vh] rounded-t-card border-t-2',
            )}
          >
            <EditorBody key={post.id} post={post} onClose={closeEditor} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
