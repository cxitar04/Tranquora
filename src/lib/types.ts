// Shapes map one-to-one to the future database tables: campaigns, ideas, posts.

export type Goal = 'More listeners' | 'More followers' | 'More email signups' | 'More clients'
export type Platform = 'Instagram' | 'Facebook' | 'LinkedIn' | 'YouTube' | 'TikTok' | 'Newsletter'
export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'
export type PostStatus = 'draft' | 'approved' | 'posted'
export type IdeaOrigin = 'sample' | 'search' | 'general' | 'claude' | 'episode'

export const PLATFORMS: Platform[] = ['Instagram', 'Facebook', 'LinkedIn', 'YouTube', 'TikTok', 'Newsletter']
export const GOALS: Goal[] = ['More listeners', 'More followers', 'More email signups', 'More clients']
export const WEEKDAYS: Weekday[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export interface Episode {
  id: string
  title: string
  releaseDate: string | null // yyyy-MM-dd
}

/** table: campaigns */
export interface Campaign {
  id: string
  showName: string
  host: string
  topic: string
  listener: string
  goal: Goal | null
  goalNumber: string
  launchDate: string // yyyy-MM-dd
  releaseDay: Weekday | null
  planStart: string
  planEnd: string
  hoursPerWeek: number
  /** Set when the user chose a lighter plan; otherwise posts per week follow the hours. */
  postsPerWeek?: number | null
  platforms: Platform[]
  voiceWords: [string, string, string]
  isHealth: boolean
  isSample: boolean
  episodes: Episode[]
}

/** table: ideas */
export interface Idea {
  id: string
  campaignId: string
  title: string
  whyNow: string
  angle: string
  sourceName: string | null
  sourceUrl: string | null
  publishedAt: string | null // yyyy-MM-dd
  origin: IdeaOrigin
  selected: boolean
  /** Set when the idea came from a moment in an episode. */
  hook?: string
  quote?: string
  time?: string | null
}

/** A moment Claude found in an episode transcript. */
export interface Moment {
  id: string
  hook: string
  quote: string
  time: string | null
  why: string
  used: boolean
}

/** table: posts */
export interface Post {
  id: string
  campaignId: string
  ideaId: string | null
  platform: Platform
  date: string // yyyy-MM-dd, local
  time: string // HH:mm, local
  title: string
  clipName: string
  /** Optional link to the recorded clip (Riverside, Google Drive, Dropbox...). */
  clipUrl?: string
  clipIsSample: boolean
  hook: string
  caption: string
  hashtags: string
  cta: string
  whyMatters: string
  addEducationLine: boolean
  status: PostStatus
}

export const STATUS_LABEL: Record<PostStatus, string> = {
  draft: 'Draft',
  approved: 'Approved',
  posted: 'Posted',
}

export const EDUCATION_LINE = 'For education only. Not a replacement for advice from your doctor.'
