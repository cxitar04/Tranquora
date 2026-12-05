export interface Flag {
  field: 'hook' | 'caption'
  start: number
  end: number
  text: string
  suggestion: string
}

// Longer phrases first so "cures anxiety" wins over "cures".
const RULES: { re: RegExp; suggest: (m: string) => string }[] = [
  { re: /\bcur(?:e|es|ed) (?:your |my )?anxiety\b/gi, suggest: () => 'can help you feel calmer' },
  { re: /\beliminate anxiety\b/gi, suggest: () => 'ease feelings of stress' },
  { re: /\binstead of your doctor\b/gi, suggest: () => 'alongside advice from your doctor' },
  { re: /\bclinically proven\b/gi, suggest: () => 'studied in research' },
  { re: /\bguaranteed\b/gi, suggest: () => 'may help' },
  { re: /\bcures\b/gi, suggest: () => 'can help with' },
  { re: /\bcured\b/gi, suggest: () => 'helped with' },
  { re: /\bcure\b/gi, suggest: () => 'help with' },
  { re: /\bheals\b/gi, suggest: () => 'supports' },
  { re: /\bheal\b/gi, suggest: () => 'support' },
  { re: /\btreatment\b/gi, suggest: () => 'practice' },
  { re: /\btreats\b/gi, suggest: () => 'supports' },
  { re: /\btreat\b/gi, suggest: () => 'support' },
  { re: /\bdiagnosis\b/gi, suggest: () => 'what you notice' },
  { re: /\bdiagnose\b/gi, suggest: () => 'notice' },
  { re: /\bprescription\b/gi, suggest: () => 'suggestion' },
  { re: /\bmedication\b/gi, suggest: () => 'daily routine' },
  { re: /\breverse\b/gi, suggest: () => 'ease' },
]

export function findFlags(text: string, field: Flag['field']): Flag[] {
  const flags: Flag[] = []
  const taken: [number, number][] = []
  for (const { re, suggest } of RULES) {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      const s = m.index, e = s + m[0].length
      if (taken.some(([a, b]) => s < b && e > a)) continue
      taken.push([s, e])
      flags.push({ field, start: s, end: e, text: m[0], suggestion: matchCase(m[0], suggest(m[0])) })
    }
  }
  return flags.sort((a, b) => a.start - b.start)
}

function matchCase(original: string, replacement: string) {
  return original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()
    ? replacement[0].toUpperCase() + replacement.slice(1)
    : replacement
}

export function applyFix(text: string, flag: Flag) {
  return text.slice(0, flag.start) + flag.suggestion + text.slice(flag.end)
}

export const PLATFORM_LIMITS: Record<string, number | null> = {
  Instagram: 2200,
  Facebook: 63206,
  LinkedIn: 3000,
  YouTube: 5000,
  TikTok: 2200,
  Newsletter: null,
}

const HEALTH_WORDS = ['health', 'stress', 'anxiety', 'sleep', 'breathwork', 'breath', 'nervous system', 'nutrition', 'fitness', 'mental health']

export function healthWordIn(text: string): string | null {
  const t = text.toLowerCase()
  // Prefer the most specific match for the explanation line.
  const order = ['mental health', 'nervous system', 'breathwork', 'nutrition', 'fitness', 'anxiety', 'stress', 'sleep', 'breath', 'health']
  for (const w of order) if (HEALTH_WORDS.includes(w) && new RegExp(`\\b${w}`, 'i').test(t)) return w
  return null
}
