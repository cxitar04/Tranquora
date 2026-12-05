import { addDays, format, parse } from 'date-fns'

export const toKey = (d: Date) => format(d, 'yyyy-MM-dd')
export const fromKey = (k: string) => parse(k, 'yyyy-MM-dd', new Date())
export const todayKey = () => toKey(new Date())
export const addDaysKey = (k: string, n: number) => toKey(addDays(fromKey(k), n))
export const longDate = (k: string) => format(fromKey(k), 'EEEE, MMMM d, yyyy')
export const shortDate = (k: string) => format(fromKey(k), 'EEEE, MMMM d')
export const monthDay = (k: string) => format(fromKey(k), 'MMMM d, yyyy')
export const weekdayName = (k: string) => format(fromKey(k), 'EEEE')
export const timeLabel = (t: string) => format(parse(t, 'HH:mm', new Date()), 'h:mm a')
export const sortPosts = <T extends { date: string; time: string }>(a: T, b: T) =>
  (a.date + a.time).localeCompare(b.date + b.time)
