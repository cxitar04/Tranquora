import { AnimatePresence, motion } from 'framer-motion'
import { AudioLines, CalendarDays, Lightbulb, Sun, Target } from 'lucide-react'
import { useStore, type Route } from '@/lib/store'
import { cn } from '@/lib/utils'
import { PlansMenu, SaveNote } from './PlansMenu'

const NAV: { r: Route; label: string; Icon: typeof Sun }[] = [
  { r: 'today', label: 'Today', Icon: Sun },
  { r: 'campaign', label: 'Campaign', Icon: Target },
  { r: 'episodes', label: 'Episodes', Icon: AudioLines },
  { r: 'ideas', label: 'Ideas', Icon: Lightbulb },
  { r: 'calendar', label: 'Calendar', Icon: CalendarDays },
]

export function TopBar() {
  const { route, go } = useStore()
  return (
    <header className="sticky top-0 z-[56] border-b border-line/25 bg-night/95 backdrop-blur">
      <div className="mx-auto flex h-[80px] max-w-[1440px] items-center gap-4 px-4 sm:px-6">
        <a href="#today" onClick={e => { e.preventDefault(); go('today') }} className="flex min-h-[44px] items-center font-display text-[30px] font-semibold leading-none tracking-[0.02em] rounded-input">
          Tranquora
        </a>
        <nav aria-label="Main menu" className="mx-auto hidden lg:block">
          <ul className="flex items-center gap-1 rounded-pill border border-line/25 p-1">
            {NAV.map(({ r, label }) => (
              <li key={r}>
                <a
                  href={`#${r}`}
                  onClick={e => { e.preventDefault(); go(r) }}
                  aria-current={route === r ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-[44px] items-center rounded-pill px-4 xl:px-6 text-button transition-colors duration-300',
                    route === r ? 'bg-sunrise text-ink-on-bright' : 'text-ink hover:bg-studio',
                  )}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-3 lg:ml-0">
          <SaveNote />
          <PlansMenu />
        </div>
      </div>
    </header>
  )
}

export function BottomNav() {
  const { route, go, editorId } = useStore()
  if (editorId) return null
  return (
    <nav aria-label="Main menu" className="fixed inset-x-0 bottom-0 z-30 border-t border-line/25 bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid max-w-[600px] grid-cols-5 gap-0.5 p-2">
        {NAV.map(({ r, label, Icon }) => (
          <li key={r}>
            <a
              href={`#${r}`}
              onClick={e => { e.preventDefault(); go(r) }}
              aria-current={route === r ? 'page' : undefined}
              className={cn(
                'flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-[16px] text-[12px] font-semibold leading-4 tracking-normal transition-colors duration-300',
                route === r ? 'bg-sunrise text-ink-on-bright' : 'text-ink',
              )}
            >
              <Icon aria-hidden className="h-5 w-5" />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function ToastBar() {
  const { toast, setToast } = useStore()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[96px] z-[70] flex justify-center px-4 lg:bottom-6" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.32 }}
            className="pointer-events-auto flex items-center gap-3 rounded-pill border border-line bg-studio py-2 pl-5 pr-2 shadow-lg"
          >
            <span>{toast.text}</span>
            {toast.undo ? (
              <button onClick={toast.undo} className="min-h-[40px] rounded-pill px-4 font-bold underline underline-offset-4">Undo</button>
            ) : (
              <button onClick={() => setToast(null)} className="min-h-[40px] rounded-pill px-3 text-label uppercase tracking-[0.16em] text-ink-muted">Close</button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function ShowLine() {
  const { campaign } = useStore()
  if (!campaign) return null
  return (
    <p className="flex flex-wrap items-center gap-2 text-label uppercase tracking-[0.16em] text-ink-muted">
      <span className="text-ink">{campaign.showName || 'Your show'}</span>
      {campaign.isSample && <span className="rounded-pill border border-line px-2 text-label text-ink">Sample plan</span>}
    </p>
  )
}

export function Loading({ text }: { text: string }) {
  return (
    <p role="status" className="flex items-center gap-3 py-6 text-ink-muted">
      <span aria-hidden className="pulse-dot h-3 w-3 rounded-pill bg-sunrise" />
      {text}
    </p>
  )
}
