import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, SAMPLE_PLAN_ID } from '@/lib/store'
import { Button } from './ui/button'

const STEPS = [
  'Tell me about your show on Campaign.',
  'Pick a few ideas, or find moments in an episode. I turn them into draft posts on your calendar.',
  'Read each draft, fix anything I flag, and approve it.',
  'Post it yourself, then mark it as posted. Each day, Today shows what to post next.',
]

/** First-visit welcome. Shows once per person; My plans can bring it back. */
export function Welcome() {
  const s = useStore()
  const first = useRef<HTMLButtonElement>(null)
  const open = s.welcomeOpen && s.saveState !== 'loading'

  const look = () => { s.closeWelcome(); if (s.activeId !== SAMPLE_PLAN_ID) s.openPlan(SAMPLE_PLAN_ID); else s.go('today') }
  const own = () => { s.closeWelcome(); s.newPlan(); s.go('campaign') }

  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => first.current?.focus(), 50)
    const k = (e: KeyboardEvent) => e.key === 'Escape' && s.closeWelcome()
    addEventListener('keydown', k)
    return () => { window.clearTimeout(t); removeEventListener('keydown', k) }
  }, [open, s.closeWelcome]) // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[85] grid place-items-center overflow-y-auto p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.32 }} className="absolute inset-0 bg-night/85" aria-hidden />
          <motion.div role="dialog" aria-modal="true" aria-labelledby="w-title"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.32 }}
            className="relative w-full max-w-[520px] rounded-card border border-line/40 bg-studio p-6 sm:p-8">
            <p className="text-label uppercase tracking-[0.18em] text-ink-muted">Welcome to Tranquora</p>
            <h2 id="w-title" className="mt-2 font-display text-title">I tell you what to post today, and why.</h2>
            <ol className="mt-5 space-y-3">
              {STEPS.map((t, i) => (
                <li key={i} className="flex gap-3">
                  <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-pill border border-line/60 text-label">{i + 1}</span>
                  <span className="pt-0.5">{t}</span>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-ink-muted">Your coach explains each step as you go.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button ref={first} onClick={look}>Look around the sample plan</Button>
              <Button variant="second" onClick={own}>Start my own plan</Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
