import type { Platform, Post } from './types'
import { EDUCATION_LINE } from './types'

/** Where "Post it" takes you. Tranquora never posts for you. */
export const PLATFORM_URL: Record<Platform, string | null> = {
  Instagram: 'https://www.instagram.com/',
  Facebook: 'https://www.facebook.com/',
  LinkedIn: 'https://www.linkedin.com/feed/',
  YouTube: 'https://studio.youtube.com/',
  TikTok: 'https://www.tiktok.com/upload',
  Newsletter: null,
}

export function postText(post: Post, health: boolean): string {
  return [post.hook, post.caption, post.addEducationLine && health ? EDUCATION_LINE : '', post.cta, post.hashtags].filter(Boolean).join('\n\n')
}

function copyNow(text: string): boolean {
  try {
    const t = document.createElement('textarea')
    t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'
    document.body.appendChild(t); t.select()
    const ok = document.execCommand('copy'); t.remove()
    return ok
  } catch { return false }
}

/** Copies text. Tries the quick way first so it still counts as the person's tap. */
export async function copyText(text: string): Promise<boolean> {
  if (copyNow(text)) return true
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}

/** Copies the post, then opens the platform in a new tab. Call straight from a tap. */
export function postIt(post: Post, health: boolean): { copied: Promise<boolean>; opened: boolean } {
  const text = postText(post, health)
  const quick = copyNow(text)
  const url = PLATFORM_URL[post.platform]
  let opened = false
  if (url) { try { opened = !!window.open(url, '_blank', 'noopener,noreferrer') || true } catch { opened = false } }
  const copied = quick ? Promise.resolve(true) : navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false)
  return { copied, opened }
}
