import { useMemo, useState, type ReactNode } from 'react'
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core'
import { addMonths, differenceInCalendarDays, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, GripVertical } from 'lucide-react'
import { useStore } from '@/lib/store'
import { STATUS_LABEL, type Post } from '@/lib/types'
import { addDaysKey, fromKey, timeLabel, toKey, todayKey } from '@/lib/dates'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tag } from '@/components/ui/tag'
import { ShowLine } from '@/components/Shell'
import { cn } from '@/lib/utils'

function PostCardBody({ post, handle }: { post: Post; handle?: ReactNode }) {
  return (
    <>
      <div className="flex items-center justify-between gap-1">
        <span className="text-label">{timeLabel(post.time)}</span>
        {handle}
      </div>
      <div className="mt-1"><Tag className="px-2 normal-case tracking-normal text-[13px]">{post.platform}</Tag></div>
      <p className="mt-1.5 font-semibold leading-snug">{post.title}</p>
      <p className="mt-1 text-label font-normal text-ink-muted">{post.clipName}</p>
      <div className="mt-2"><Tag className="px-2 normal-case tracking-normal text-[13px]">{STATUS_LABEL[post.status]}</Tag></div>
    </>
  )
}

function DraggablePost({ post, highlight }: { post: Post; highlight: boolean }) {
  const { openEditor } = useStore()
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: post.id })
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'relative rounded-[12px] border bg-night p-2.5 transition-[outline-color] duration-300',
        highlight ? 'border-sunrise outline outline-2 outline-sunrise' : 'border-line/35',
        isDragging && 'opacity-40',
      )}
    >
      <PostCardBody
        post={post}
        handle={
          <button
            {...listeners}
            {...attributes}
            aria-label={`Move ${post.title} to another day. Press space, then arrow keys.`}
            className="relative z-10 -my-1 -mr-1 grid h-8 w-8 cursor-grab touch-none place-items-center rounded-[6px] text-ink-muted hover:text-ink active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        }
      />
      <button
        onClick={() => openEditor(post.id)}
        className="absolute inset-0 rounded-[12px]"
        aria-label={`${post.title}, ${post.platform}, ${timeLabel(post.time)}, ${STATUS_LABEL[post.status]}. Open the post.`}
      />
    </div>
  )
}

function DayColumn({ day, posts, highlightIds, episode }: { day: string; posts: Post[]; highlightIds: string[]; episode?: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: day })
  const isToday = day === todayKey()
  const d = fromKey(day)
  return (
    <section
      ref={setNodeRef}
      aria-label={`${format(d, 'EEEE, MMMM d')}${isToday ? ', today' : ''}`}
      className={cn(
        'flex min-h-[320px] flex-col rounded-card bg-studio p-2.5 transition-colors duration-300',
        isToday ? 'border-2 border-sunrise' : 'border border-line/25',
        isOver && 'bg-[#22397f]',
      )}
    >
      <header className="px-1 pb-2">
        <p className="text-label uppercase tracking-[0.16em] text-ink-muted">{format(d, 'EEE')}</p>
        <p className="flex items-center gap-2">
          <span className={cn('font-display text-heading', isToday && 'grid h-8 min-w-8 place-items-center rounded-pill bg-sunrise px-1.5 text-ink-on-bright')}>{format(d, 'd')}</span>
          {isToday && <span className="text-label">Today</span>}
        </p>
        {episode && (
          <p className="mt-1.5 text-label font-normal leading-tight">
            <span className="block font-semibold">Episode day</span>
            <span className="text-ink-muted">{episode}</span>
          </p>
        )}
      </header>
      <div className="flex flex-1 flex-col gap-2">
        {posts.map(p => <DraggablePost key={p.id} post={p} highlight={highlightIds.includes(p.id)} />)}
        {posts.length === 0 && <p className="px-1 text-label font-normal text-ink-muted">Nothing planned.</p>}
      </div>
    </section>
  )
}

function ListDay({ day, posts, highlightIds, episode }: { day: string; posts: Post[]; highlightIds: string[]; episode?: string }) {
  const { openEditor } = useStore()
  const isToday = day === todayKey()
  return (
    <section aria-label={format(fromKey(day), 'EEEE, MMMM d')} className={cn('rounded-card bg-studio p-4', isToday ? 'border-2 border-sunrise' : 'border border-line/25')}>
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="font-display text-heading">{format(fromKey(day), 'EEEE, MMMM d')}</h2>
        {isToday && <span className="rounded-pill bg-sunrise px-2.5 py-0.5 text-label text-ink-on-bright">Today</span>}
      </header>
      {episode && <p className="mt-1 text-label"><span className="font-semibold">Episode day:</span> <span className="font-normal text-ink-muted">{episode}</span></p>}
      <ul className="mt-3 space-y-2">
        {posts.map(p => (
          <li key={p.id}>
            <button onClick={() => openEditor(p.id)} className={cn('block w-full rounded-[12px] border bg-night p-3 text-left min-h-[44px]', highlightIds.includes(p.id) ? 'border-sunrise outline outline-2 outline-sunrise' : 'border-line/35')}>
              <PostCardBody post={p} />
            </button>
          </li>
        ))}
        {posts.length === 0 && <li className="text-label font-normal text-ink-muted">Nothing planned.</li>}
      </ul>
    </section>
  )
}

export function CalendarScreen() {
  const { posts, campaign, highlightIds, calendarFocus, movePost, go, openEditor } = useStore()
  const today = todayKey()
  const [view, setView] = useState<'week' | 'month'>('week')
  const [weekStart, setWeekStart] = useState(() => {
    if (!calendarFocus) return today
    const diff = differenceInCalendarDays(fromKey(calendarFocus), fromKey(today))
    return addDaysKey(today, Math.floor(diff / 7) * 7)
  })
  const [month, setMonth] = useState(() => startOfMonth(fromKey(calendarFocus ?? today)))
  const [dragId, setDragId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  )

  const byDay = useMemo(() => {
    const m = new Map<string, Post[]>()
    for (const p of posts) m.set(p.date, [...(m.get(p.date) ?? []), p])
    return m
  }, [posts])
  const episodeOn = useMemo(() => {
    const m = new Map<string, string>()
    campaign?.episodes.forEach(e => e.releaseDate && m.set(e.releaseDate, e.title))
    return m
  }, [campaign])

  const weekDays = Array.from({ length: 7 }, (_, i) => addDaysKey(weekStart, i))
  const monthDays = eachDayOfInterval({ start: startOfWeek(startOfMonth(month)), end: endOfWeek(endOfMonth(month)) }).map(toKey)
  const monthListDays = monthDays.filter(d => isSameMonth(fromKey(d), month) && (byDay.has(d) || d === today))

  const s = fromKey(weekDays[0]), e = fromKey(weekDays[6])
  const title = view === 'month'
    ? format(month, 'MMMM yyyy')
    : isSameMonth(s, e) ? format(s, 'MMMM yyyy') : `${format(s, 'MMMM yyyy')} to ${format(e, 'MMMM yyyy')}`

  const step = (dir: 1 | -1) => view === 'week' ? setWeekStart(addDaysKey(weekStart, 7 * dir)) : setMonth(addMonths(month, dir))
  const showingToday = view === 'week' ? weekDays.includes(today) : isSameMonth(month, fromKey(today))
  const rangeEmpty = (view === 'week' ? weekDays : monthDays.filter(d => isSameMonth(fromKey(d), month))).every(d => !byDay.has(d))

  const onDragStart = (ev: DragStartEvent) => setDragId(String(ev.active.id))
  const onDragEnd = (ev: DragEndEvent) => {
    setDragId(null)
    if (ev.over) movePost(String(ev.active.id), String(ev.over.id))
  }
  const dragPost = dragId ? posts.find(p => p.id === dragId) : null

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-hero">{title}</h1>
          <div className="mt-2"><ShowLine /></div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Calendar view" className="flex rounded-pill border-2 border-line p-1">
            {(['week', 'month'] as const).map(v => (
              <button key={v} role="radio" aria-checked={view === v} onClick={() => setView(v)}
                className={cn('min-h-[40px] rounded-pill px-4 font-semibold transition-colors duration-300', view === v ? 'bg-ink text-night' : 'text-ink')}>
                {v === 'week' ? 'Week' : 'Month'}
              </button>
            ))}
          </div>
          <button onClick={() => step(-1)} aria-label={view === 'week' ? 'Previous week' : 'Previous month'} className="grid h-11 w-11 place-items-center rounded-pill border-2 border-line"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => step(1)} aria-label={view === 'week' ? 'Next week' : 'Next month'} className="grid h-11 w-11 place-items-center rounded-pill border-2 border-line"><ChevronRight className="h-5 w-5" /></button>
          {!showingToday && <Button variant="second" size="sm" onClick={() => { setWeekStart(today); setMonth(startOfMonth(fromKey(today))) }}>Back to today</Button>}
        </div>
      </div>

      {rangeEmpty && (
        <Card className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p>Nothing planned {view === 'week' ? 'these 7 days' : 'this month'} yet.</p>
          <Button variant="second" size="sm" onClick={() => go('ideas')}>Pick ideas</Button>
        </Card>
      )}

      {view === 'week' && (
        <>
          <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragId(null)}>
            <div className="mt-6 hidden overflow-x-auto pb-2 md:block">
              <div className="grid min-w-[840px] grid-cols-7 gap-2">
                {weekDays.map(d => <DayColumn key={d} day={d} posts={byDay.get(d) ?? []} highlightIds={highlightIds} episode={episodeOn.get(d)} />)}
              </div>
            </div>
            <DragOverlay dropAnimation={{ duration: 200 }}>
              {dragPost && <div className="w-[150px] rounded-[12px] border-2 border-ink bg-night p-2.5 shadow-xl"><PostCardBody post={dragPost} /></div>}
            </DragOverlay>
          </DndContext>
          <p className="mt-3 hidden text-label font-normal text-ink-muted md:block">Drag a post by its handle to move it to another day.</p>
          <div className="mt-6 space-y-4 md:hidden">
            {weekDays.map(d => <ListDay key={d} day={d} posts={byDay.get(d) ?? []} highlightIds={highlightIds} episode={episodeOn.get(d)} />)}
          </div>
        </>
      )}

      {view === 'month' && (
        <>
          <div className="mt-6 hidden md:block">
            <div className="grid grid-cols-7 border-l border-t border-line" role="grid" aria-label={format(month, 'MMMM yyyy')}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                <div key={d} role="columnheader" className="border-b border-r border-line px-2 py-1.5 text-label uppercase tracking-[0.16em] text-ink-muted">{d}</div>
              ))}
              {monthDays.map(d => {
                const inMonth = isSameMonth(fromKey(d), month)
                const isToday = d === today
                const list = byDay.get(d) ?? []
                return (
                  <div key={d} role="gridcell" className={cn('min-h-[112px] border-b border-r border-line p-1.5', !inMonth && 'opacity-50', isToday && 'outline outline-2 -outline-offset-2 outline-sunrise')}>
                    <div className="flex items-center gap-1.5">
                      <span className={cn('grid h-7 min-w-7 place-items-center rounded-pill px-1 text-label', isToday && 'bg-sunrise text-ink-on-bright')}>{format(fromKey(d), 'd')}</span>
                      {isToday && <span className="text-label">Today</span>}
                    </div>
                    {episodeOn.get(d) && <p className="mt-0.5 px-1 text-[12px] font-semibold leading-4">Episode day</p>}
                    <ul className="mt-1 space-y-1">
                      {list.slice(0, 3).map(p => (
                        <li key={p.id}>
                          <button onClick={() => openEditor(p.id)} className="block w-full truncate rounded-[6px] border border-line/30 bg-studio px-1.5 py-0.5 text-left text-[13px] leading-5" title={`${p.title} (${STATUS_LABEL[p.status]})`}>
                            {p.title}<span className="sr-only">, {STATUS_LABEL[p.status]}</span>
                          </button>
                        </li>
                      ))}
                      {list.length > 3 && <li className="px-1 text-[12px] text-ink-muted">{list.length - 3} more</li>}
                    </ul>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="mt-6 space-y-4 md:hidden">
            {monthListDays.map(d => <ListDay key={d} day={d} posts={byDay.get(d) ?? []} highlightIds={highlightIds} episode={episodeOn.get(d)} />)}
          </div>
        </>
      )}
    </div>
  )
}
