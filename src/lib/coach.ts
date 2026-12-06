import type { FieldTip } from './store'

export type CoachKey =
  | 'today-empty' | 'today-plan' | 'today-caughtup'
  | 'campaign' | 'episodes' | 'ideas' | 'calendar-drafts' | 'calendar-clear'
  | 'editor' | 'editor-flagged' | 'editor-approved'

export type CoachAction =
  | 'go-campaign' | 'open-today-post' | 'go-calendar' | 'save-campaign' | 'add-to-calendar'
  | 'open-next-draft' | 'focus-approve' | 'use-calmer-words' | 'go-today' | 'go-ideas'

export interface CoachView {
  key: CoachKey
  step: 1 | 2 | 3 | 4
  now: string
  why: string
  next: string
  button: { label: string; action: CoachAction }
  help: string
}

export const STEPS = ['Set up your show', 'Pick ideas', 'Plan your posts', 'Approve and post']

export const FIELD_TIPS: Record<Exclude<FieldTip, null>, string> = {
  show: 'Your show name and what it’s about, in a few words.',
  listeners: "Picture 1 person. Katrina's is a high performer under stress who can't switch off.",
  goal: 'Pick 1 goal. One is easier to track than three.',
  dates: 'Your launch date and how long this plan runs. 30 days is a good start.',
  hours: "Be honest. I'll only plan what fits your week.",
}

export function coachFor(key: CoachKey, opts: { todayCount?: number; flagWord?: string; flagFix?: string } = {}): CoachView {
  switch (key) {
    case 'today-empty':
      return { key, step: 1,
        now: "Let's set up your show. It takes about 3 minutes.",
        why: 'I build your plan from what you tell me.',
        next: "I'll find 5 timely ideas for your show.",
        button: { label: 'Set up my show', action: 'go-campaign' },
        help: 'Start with your show name and one line about your topic. You can change any answer later.' }
    case 'today-plan': {
      const n = opts.todayCount ?? 1
      return { key, step: 4,
        now: `You have ${n} ${n === 1 ? 'post' : 'posts'} today. Mark it as posted once it's live.`,
        why: 'A steady rhythm helps your listeners know when to expect you.',
        next: "Tomorrow's task shows here in the morning.",
        button: { label: "Open today's post", action: 'open-today-post' },
        help: 'Post the clip in the app you use, then come back and tap "Mark as posted". Tranquora never posts for you.' }
    }
    case 'today-caughtup':
      return { key, step: 4,
        now: "You're all caught up for today.",
        why: 'Rest counts. A calm plan is one you can keep.',
        next: 'Come back tomorrow for your next task.',
        button: { label: 'Open the calendar', action: 'go-calendar' },
        help: 'Nothing to write today. If you have a spare minute, read tomorrow’s draft so it’s ready.' }
    case 'campaign':
      return { key, step: 1,
        now: 'Answer 5 short questions about your show.',
        why: 'A clear goal and honest hours keep your plan small enough to keep.',
        next: "Then pick ideas you'd enjoy talking about.",
        button: { label: 'Save and see ideas', action: 'save-campaign' },
        help: 'For your topic, try: "Short breath practices for busy people who can’t switch off." Plain words work best.' }
    case 'episodes':
      return { key, step: 2,
        now: 'Paste an episode transcript, and I’ll find 5 moments worth sharing.',
        why: 'Your best posts come from what you already said on the show.',
        next: 'Add the moments you like to your ideas, then to your calendar.',
        button: { label: 'See my ideas', action: 'go-ideas' },
        help: 'In Riverside, open your recording and export the transcript as a text file. Then pick that file here, or copy and paste the text.' }
    case 'ideas':
      return { key, step: 2,
        now: "Pick 1 to 3 ideas you'd enjoy talking about.",
        why: 'Timely topics give people a reason to listen this week.',
        next: "I'll draft a hook and caption for each one and put it on your calendar.",
        button: { label: 'Add to my calendar', action: 'add-to-calendar' },
        help: 'Choose the idea you could talk about for 5 minutes without notes. That one will sound most like you.' }
    case 'calendar-drafts':
      return { key, step: 3,
        now: 'Open each draft and make it sound like you.',
        why: 'Your listeners follow you, not an app.',
        next: "Approve it when you've checked the facts.",
        button: { label: 'Open the next draft', action: 'open-next-draft' },
        help: 'Read the hook out loud. If you wouldn’t say it to a friend, change it until you would.' }
    case 'calendar-clear':
      return { key, step: 3,
        now: 'Every post on your calendar is approved.',
        why: "Approved posts are the ones you've read and checked.",
        next: 'Your next task shows on Today.',
        button: { label: 'Go to today', action: 'go-today' },
        help: 'Drag a post to another day if your week changes. I’ll tell you where it moved.' }
    case 'editor':
      return { key, step: 4,
        now: 'Read it through and make it sound like you.',
        why: 'Your listeners follow you, not an app.',
        next: "Tick the box and approve when you've checked the facts.",
        button: { label: 'Check and approve', action: 'focus-approve' },
        help: 'Try opening with a question your listener asks themselves, like "Can’t switch off at night?"' }
    case 'editor-flagged':
      return { key, step: 4,
        now: `This line says '${opts.flagWord ?? 'cures'}'. Try '${opts.flagFix ?? 'can help you feel calmer'}'.`,
        why: 'Health claims need care. I flag words, and you check the facts.',
        next: 'Fix it, then approve.',
        button: { label: 'Use the calmer words', action: 'use-calmer-words' },
        help: 'Talk about how a practice can feel, not what it fixes. "Can help you feel calmer" is honest and still inviting.' }
    case 'editor-approved':
      return { key, step: 4,
        now: 'Nice. That post is ready.',
        why: "Approved posts are the ones you've read and checked.",
        next: 'Your next task shows on Today.',
        button: { label: 'Go to today', action: 'go-today' },
        help: 'When it’s live, tap "Mark as posted" so your plan stays up to date.' }
  }
}
