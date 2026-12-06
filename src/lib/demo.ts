import type { Campaign, Idea, Platform, Post } from './types'
import { addDaysKey, todayKey } from './dates'

export const SAMPLE_CAMPAIGN_ID = 'camp-sample'

export function sampleCampaign(): Campaign {
  return {
    id: SAMPLE_CAMPAIGN_ID,
    showName: 'Regulated Resilience',
    host: 'Katrina',
    topic: 'Nervous system regulation, breathwork, stress and recovery',
    listener: "High performers living with extreme stress who can't come down or recover.",
    goal: 'More listeners',
    goalNumber: '10 new followers in 30 days',
    launchDate: '2026-12-08',
    releaseDay: 'Tuesday',
    planStart: '2026-12-05',
    planEnd: '2027-01-04',
    hoursPerWeek: 5,
    platforms: ['Instagram', 'Facebook', 'LinkedIn', 'YouTube'],
    voiceWords: ['knowledgeable', 'caring', 'sincere'],
    isHealth: true,
    isSample: true,
    episodes: [
      { id: 'ep-0', title: 'Trailer', releaseDate: null },
      { id: 'ep-1', title: 'Episode 1 (title coming)', releaseDate: '2026-12-08' },
      { id: 'ep-2', title: 'Episode 2 (title coming)', releaseDate: '2026-12-15' },
      { id: 'ep-3', title: 'Episode 3 (title coming)', releaseDate: '2026-12-22' },
      { id: 'ep-4', title: 'Episode 4 (title coming)', releaseDate: '2026-12-29' },
    ],
  }
}

type Seed = [date: string, time: string, platform: Platform, title: string, clip: string, hook: string, caption: string, why: string, forceDraft?: boolean]

const TAGS = '#nervoussystem #breathwork #stressrecovery #regulatedresilience'

const SEEDS: Seed[] = [
  ['2026-12-05', '12:00', 'Instagram', 'Post your teaser clip', 'Trailer cut, 30 sec',
    "Can't switch off, even when you finally stop?",
    "Regulated Resilience starts Tuesday. It's a show for people who perform under pressure and can't seem to come back down. Here's 30 seconds of what's coming.",
    'A teaser three days out gives people time to follow before launch day.'],
  ['2026-12-06', '10:00', 'Facebook', 'Share the trailer', 'Trailer cut, 30 sec',
    'Stress is a body thing before it is a mind thing.',
    "In two days I'm launching a podcast about how your nervous system handles pressure, and how to help it settle. Watch the trailer and tell me what you'd want me to cover.",
    'Asking a question gets your first comments before the show is even out.'],
  ['2026-12-07', '18:00', 'LinkedIn', 'Launch is tomorrow', 'Trailer cut, 15 sec',
    'High performers are great at going. Most of us never learned how to stop.',
    "Tomorrow I launch Regulated Resilience, a weekly podcast on stress, breath and recovery for people who carry a lot. New episodes every Tuesday.",
    'Your work network is full of the exact person your show is for.'],
  ['2026-12-08', '08:00', 'Instagram', 'Episode 1 is live', 'Ep 1 breath practice, 45 sec',
    'Episode 1 is here. Take one slow breath with me.',
    "Regulated Resilience is live. In the first episode I walk you through a simple breath practice you can use between meetings. Link in bio.",
    'Launch day is when your friends and early followers are most likely to share.'],
  ['2026-12-08', '09:00', 'Facebook', 'Episode 1 is live', 'Ep 1 breath practice, 45 sec',
    "It's launch day for Regulated Resilience.",
    "Episode 1 is out now. If you've ever felt wired and tired at the same time, this one is for you. Listen wherever you get podcasts.",
    'A launch post on each place you post makes day one easy to find.'],
  ['2026-12-08', '10:00', 'LinkedIn', 'Episode 1 is live', 'Ep 1 opening, 60 sec',
    'Recovery is part of performance, not a break from it.',
    "Episode 1 of Regulated Resilience is live. We talk about why your body stays on high alert after a hard week, and one small way to help it settle.",
    'Professionals share useful ideas with their teams, so give them one.'],
  ['2026-12-08', '12:00', 'YouTube', 'Episode 1 is live', 'Ep 1 opening, 60 sec',
    'Episode 1: why you cannot come down after a stressful day',
    "Watch the first minute of Regulated Resilience, then catch the full episode. New episodes every Tuesday.",
    'YouTube keeps showing clips to new people for weeks after you post.'],
  ['2026-12-10', '12:00', 'Instagram', 'Share a breath practice', 'Ep 1 breath practice, 45 sec',
    'This breathing trick cures anxiety.',
    "Try this with me: breathe in for 4, out for 6, five times. It's the practice from Episode 1, and it takes less than a minute.",
    'A practice people can try right now gives them a reason to save and share.', true],
  ['2026-12-12', '10:00', 'Facebook', 'Ask your listeners a question', 'Ep 1 opening question, 30 sec',
    'When was the last time you felt fully rested?',
    "I asked this at the start of Episode 1 and I'd love your answer. Tell me in the comments.",
    'Comments tell you what to talk about next.'],
  ['2026-12-14', '18:00', 'LinkedIn', 'Episode 2 is tomorrow', 'Ep 2 opening question, 30 sec',
    'What does your body do the moment a deadline lands?',
    'Episode 2 of Regulated Resilience comes out tomorrow. We look at the first signs your stress response is switching on.',
    'A reminder the day before brings back people who liked Episode 1.'],
  ['2026-12-15', '08:00', 'Instagram', 'Episode 2 is live', 'Ep 2 opening question, 30 sec',
    'Episode 2 is out. Notice your shoulders right now.',
    'New episode: the early signs of stress, and what to do in the first two minutes. Link in bio.',
    'Posting on release day keeps your weekly rhythm steady.'],
  ['2026-12-15', '12:00', 'YouTube', 'Episode 2 highlight', 'Ep 2 highlight, 60 sec',
    'The 2 minute reset I use before hard conversations',
    'A one minute highlight from Episode 2 of Regulated Resilience.',
    'Short highlights bring new listeners to the full episode.'],
  ['2026-12-17', '12:00', 'Facebook', 'Share a recovery tip', 'Ep 2 recovery tip, 40 sec',
    'Rest is a skill. You can practice it.',
    'One idea from Episode 2: plan your recovery like you plan your work. Five quiet minutes counts.',
    'A simple tip midweek keeps your show in people’s feeds.'],
  ['2026-12-19', '10:00', 'Instagram', 'Behind the mic', 'Ep 2 behind the mic, 20 sec',
    'What recording a podcast about stress taught me about my own.',
    'A quick look behind the mic this week. Being honest about my own stress is part of why I started this show.',
    'People follow hosts they feel they know.'],
  ['2026-12-21', '18:00', 'LinkedIn', 'Episode 3 is tomorrow', 'Ep 3 opening question, 30 sec',
    'Holiday weeks can be the hardest weeks to rest.',
    'Tomorrow on Regulated Resilience: how to stay steady through a busy holiday week.',
    'Timely topics give people a reason to listen this week.'],
  ['2026-12-22', '08:00', 'Instagram', 'Episode 3 is live', 'Ep 3 breath practice, 45 sec',
    'Episode 3 is live. A calmer holiday starts with one breath.',
    'New episode out now. Three small habits for a steadier week. Link in bio.',
    'Release day posts remind your listeners when to expect you.'],
  ['2026-12-24', '10:00', 'Facebook', 'A calm moment for the holidays', 'Ep 3 holiday reset, 30 sec',
    'If today feels like a lot, take this 30 seconds for yourself.',
    'A short pause from Episode 3. Wishing you a gentle day.',
    'A kind, short post fits a day when people scroll less.'],
  ['2026-12-26', '12:00', 'YouTube', 'Episode 3 short', 'Ep 3 highlight, 45 sec',
    'How to come back down after a big day',
    'A short clip from Episode 3 of Regulated Resilience.',
    'The quiet days after a holiday are good for catching up on listening.'],
  ['2026-12-28', '18:00', 'LinkedIn', 'Episode 4 is tomorrow', 'Ep 4 opening question, 30 sec',
    'Before you set goals for next year, check in with your body.',
    'Episode 4 comes out tomorrow: setting goals you can keep without burning out.',
    'End-of-year planning is on everyone’s mind this week.'],
  ['2026-12-29', '08:00', 'Instagram', 'Episode 4 is live', 'Ep 4 breath practice, 45 sec',
    'Episode 4 is live. Goals that leave room to breathe.',
    'New episode out now. Link in bio.',
    'Release day posts keep your weekly rhythm steady.'],
  ['2026-12-31', '12:00', 'Facebook', 'Year-end reflection', 'Ep 4 reflection, 30 sec',
    'What helped you recover this year?',
    'Thank you for listening to the first four episodes. Tell me one thing that helped you rest this year.',
    'A thank you post builds goodwill with your first listeners.'],
  ['2027-01-02', '10:00', 'Instagram', 'New year, steady breath', 'Ep 1 breath practice, 45 sec',
    'Start the year with one slow breath.',
    'If you are new here, Episode 1 has the breath practice I use every day. Link in bio.',
    'New followers in January may not have heard your first episode.'],
]

export function samplePosts(today = todayKey()): Post[] {
  const soon = addDaysKey(today, 3)
  return SEEDS.map(([date, time, platform, title, clip, hook, caption, why, forceDraft], i) => {
    const status = forceDraft ? 'draft' : date < today ? 'posted' : date <= soon ? 'approved' : 'draft'
    return {
      id: `post-sample-${i + 1}`,
      campaignId: SAMPLE_CAMPAIGN_ID,
      ideaId: null,
      platform, date, time, title,
      clipName: clip,
      clipIsSample: true,
      hook, caption,
      hashtags: TAGS,
      cta: platform === 'LinkedIn' ? 'Follow the show for new episodes every Tuesday.' : 'Follow so you catch every Tuesday episode.',
      whyMatters: why,
      addEducationLine: true,
      status,
    }
  })
}

type IdeaSeed = [title: string, whyNow: string, angle: string]

const IDEAS_A: IdeaSeed[] = [
  ['Holiday stress and the body', 'December is one of the most stressful months of the year for many people. They are looking for ways to cope right now.', 'Share one breath practice for the moment a family gathering starts to feel like too much.'],
  ['Why rest feels hard for high achievers', 'End-of-year reviews and deadlines are landing this week.', 'Talk about why your body stays on alert even after the work is done.'],
  ['New year goals without burnout', 'People start planning next year in the last two weeks of December.', 'Offer a way to set goals that include recovery from day one.'],
  ['Sleep after a stressful day', 'Long dark evenings and busy calendars make sleep a common worry this month.', 'Walk through a short wind-down routine you use yourself.'],
  ['The 2 minute reset at work', 'Many teams are wrapping up the year under pressure.', 'Show a reset someone can do at their desk without anyone noticing.'],
]
const IDEAS_B: IdeaSeed[] = [
  ['Breath and focus before big moments', 'Performance reviews and presentations cluster at the end of the year.', 'Share how you prepare your body before a high pressure moment.'],
  ['Saying no during the holidays', 'Invitations and obligations pile up in December.', 'Talk about how boundaries help your nervous system settle.'],
  ['Cold weather and low energy', 'Shorter days leave many people feeling flat this time of year.', 'Offer small ways to move and breathe that fit a busy winter day.'],
  ['What recovery actually looks like', 'People are planning time off and wondering how to make it count.', 'Explain the difference between stopping and truly recovering.'],
  ['Stress after the holidays', 'The first week back in January brings its own pressure.', 'Prepare listeners now with a simple plan for the return.'],
]

export function sampleIdeas(set: 0 | 1 = 0, campaignId = SAMPLE_CAMPAIGN_ID): Idea[] {
  const seeds = set === 0 ? IDEAS_A : IDEAS_B
  return seeds.map(([title, whyNow, angle], i) => ({
    id: `idea-${set}-${i + 1}-${Date.now().toString(36)}`,
    campaignId,
    title, whyNow, angle,
    sourceName: null, sourceUrl: null, publishedAt: null,
    origin: 'sample',
    selected: false,
  }))
}

export function blankCampaign(today = todayKey()): Campaign {
  return {
    id: `camp-${Date.now().toString(36)}`,
    showName: '', host: '', topic: '', listener: '',
    goal: null, goalNumber: '',
    launchDate: today, releaseDay: null,
    planStart: today, planEnd: addDaysKey(today, 30),
    hoursPerWeek: 3,
    platforms: [],
    voiceWords: ['', '', ''],
    isHealth: false,
    isSample: false,
    episodes: [],
  }
}

/** Katrina's first drafts for the sample ideas. Each has one risky phrase on purpose,
 *  so the safety check has something to catch in the demo. */
export const SAMPLE_DRAFTS: Record<string, { hook: string; caption: string }> = {
  'Holiday stress and the body': { hook: 'This 2 minute breath cures anxiety before family dinners.', caption: 'Holiday gatherings can feel like a lot. Before you walk in, breathe in for 4 and out for 6, five times. It takes less than 2 minutes.' },
  'Why rest feels hard for high achievers': { hook: 'Rest cures anxiety, but most of us never learned how.', caption: 'You finished the work, so why does your body still feel switched on? In this week’s episode I talk about why rest can feel hard, and one small way to start.' },
  'New year goals without burnout': { hook: 'This goal-setting habit cures anxiety about the new year.', caption: 'Before you set big goals, plan your recovery first. I share how I build rest into my year from day one.' },
  'Sleep after a stressful day': { hook: 'My wind-down routine cures anxiety at bedtime.', caption: 'Long days can follow you to bed. Here is the short wind-down routine I use when my mind won’t slow down.' },
  'The 2 minute reset at work': { hook: 'This desk reset cures anxiety in 2 minutes.', caption: 'You don’t need a quiet room to reset. Here is a breath you can do at your desk without anyone noticing.' },
  'Breath and focus before big moments': { hook: 'This breath cures anxiety before big presentations.', caption: 'Before a high pressure moment, I take 60 seconds for my breath. Here is exactly what I do.' },
  'Saying no during the holidays': { hook: 'Saying no cures anxiety more than you think.', caption: 'Invitations pile up this time of year. Boundaries give your body room to settle.' },
  'Cold weather and low energy': { hook: 'This winter walk cures anxiety and low energy.', caption: 'Shorter days can leave you flat. Ten minutes of slow walking and steady breathing can change your afternoon.' },
  'What recovery actually looks like': { hook: 'Real recovery cures anxiety. Stopping is not the same thing.', caption: 'Time off and true recovery are different. In this episode I explain the difference and how to plan for both.' },
  'Stress after the holidays': { hook: 'This simple plan cures anxiety about going back to work.', caption: 'The first week back can bring its own pressure. Here is a short plan to make it gentler.' },
}

/** Short sample transcript from Katrina's first episode, for the Episodes tab demo. */
export const SAMPLE_TRANSCRIPT = `Regulated Resilience, Episode 1: Why you can't switch off

[00:00] Katrina: Welcome to Regulated Resilience. I'm Katrina, and this show is for people who are great at their jobs and terrible at coming down after them.
[01:12] Katrina: Here's what I hear every week. "I'm exhausted, but the second my head hits the pillow, my brain starts a meeting."
[02:40] Katrina: That's not a willpower problem. Your body is still acting like the day isn't over.
[04:05] Katrina: So let's try one thing together. Breathe in for 4. Out for 6. The longer exhale is the part that tells your body it can slow down.
[05:30] Katrina: Do that five times. It takes less than a minute, and you can do it in the car before you walk in the door.
[07:18] Katrina: A lot of my listeners tell me the hardest part isn't the work. It's the 20 minutes after work, when they're home but their body is still at the office.
[09:02] Katrina: I call that the landing strip. Give yourself a landing strip. A short walk, a shower, a song. Something that says, the day is done.
[11:45] Katrina: And please, if you've tried all of this and you still can't sleep for weeks, talk to your doctor. This show is for education, not a replacement for care.
[13:20] Katrina: Next week, we'll talk about the holidays, and why family dinners can feel like a second shift.
[14:10] Katrina: Thanks for listening. Take one slow breath before you press stop.`

export const SAMPLE_MOMENTS: { hook: string; quote: string; time: string; why: string }[] = [
  { hook: 'Your brain starts a meeting the second you lie down?', quote: "I'm exhausted, but the second my head hits the pillow, my brain starts a meeting.", time: '01:12', why: 'Your listeners will see themselves in this line right away.' },
  { hook: "It's not a willpower problem.", quote: "That's not a willpower problem. Your body is still acting like the day isn't over.", time: '02:40', why: 'It takes the blame off your listener, which makes them want to hear more.' },
  { hook: 'A 1 minute breath for the car, before you walk in the door.', quote: 'Breathe in for 4. Out for 6. The longer exhale is the part that tells your body it can slow down.', time: '04:05', why: 'A short practice people can try while they watch.' },
  { hook: 'Give yourself a landing strip after work.', quote: 'I call that the landing strip. Give yourself a landing strip. A short walk, a shower, a song.', time: '09:02', why: 'A simple name people will remember and repeat.' },
  { hook: 'The hardest part of the day might be the 20 minutes after work.', quote: "It's the 20 minutes after work, when they're home but their body is still at the office.", time: '07:18', why: 'A surprising angle that starts a conversation in the comments.' },
]
