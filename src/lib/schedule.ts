import { startOfWeek } from 'date-fns'
import type { Campaign, Post } from './types'
import { addDaysKey, fromKey, toKey, weekdayName } from './dates'

export const postsPerWeekFromHours = (hours: number) => Math.min(7, Math.max(1, Math.round(hours)))
export const perWeek = (c: Campaign | null) => c?.postsPerWeek ?? postsPerWeekFromHours(c?.hoursPerWeek ?? 3)

const weekOf = (d: string) => toKey(startOfWeek(fromKey(d), { weekStartsOn: 1 }))

function weekStats(posts: Post[], wk: string) {
  const inWeek = posts.filter(p => weekOf(p.date) === wk)
  return { count: inWeek.length, empty: 7 - new Set(inWeek.map(p => p.date)).size }
}

/**
 * Scheduling rules for a new or moved post:
 * 1 post per platform per day, no more than the plan's posts per week,
 * and at least 1 empty day each week. A move never fails for a rule the
 * week was already breaking before the move (so older posts don't block).
 */
export function canPlace(posts: Post[], post: Post, date: string, limit: number): { ok: true } | { ok: false; reason: string } {
  const others = posts.filter(p => p.id !== post.id)
  const day = weekdayName(date)
  if (others.some(p => p.date === date && p.platform === post.platform)) {
    return { ok: false, reason: `${post.platform} already has a post on ${day}. Pick another day.` }
  }
  const wk = weekOf(date)
  const before = weekStats(posts, wk)
  const after = weekStats([...others, { ...post, date }], wk)
  if (after.count > limit && after.count > before.count) {
    return { ok: false, reason: `That week already has ${before.count} posts. Your plan allows ${limit} a week.` }
  }
  if (after.empty < 1 && after.empty < before.empty) {
    return { ok: false, reason: 'Each week keeps at least 1 empty day so you can rest.' }
  }
  return { ok: true }
}

export function findSlot(posts: Post[], post: Post, from: string, limit: number, maxDays = 120): string | null {
  for (let i = 0; i < maxDays; i++) {
    const d = addDaysKey(from, i)
    if (canPlace(posts, post, d, limit).ok) return d
  }
  return null
}
