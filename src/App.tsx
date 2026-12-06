import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from './lib/store'
import { BottomNav, Loading, ToastBar, TopBar } from './components/Shell'
import { CoachAside, CoachMobile } from './components/Coach'
import { PostEditor } from './components/PostEditor'
import { Welcome } from './components/Welcome'
import { TodayScreen } from './screens/Today'
import { CampaignScreen } from './screens/Campaign'
import { IdeasScreen } from './screens/Ideas'
import { EpisodesScreen } from './screens/Episodes'
import { CalendarScreen } from './screens/Calendar'

export default function App() {
  const { route, saveState } = useStore()
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-pill focus:bg-ink focus:px-4 focus:py-2 focus:text-night">Skip to main content</a>
      <TopBar />
      <div className="mx-auto flex max-w-[1440px] gap-10 px-5 pt-10 sm:px-10">
        <main id="main" className="min-w-0 flex-1 pb-[140px] lg:pb-10">
          {saveState === 'memory' && <p role="status" className="mb-6 text-label font-normal text-ink-muted">Saving isn't on here, so changes last until you close this page.</p>}
          {saveState === 'error' && <p role="alert" className="mb-6 rounded-card border border-line/40 bg-studio p-4">That didn't save. Check your connection and try again.</p>}
          {saveState === 'loading' ? <Loading text="Opening your plans..." /> : <AnimatePresence mode="wait" initial={false}>
            <motion.div key={route} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.32 }}>
              {route === 'today' && <TodayScreen />}
              {route === 'campaign' && <CampaignScreen />}
              {route === 'episodes' && <EpisodesScreen />}
              {route === 'ideas' && <IdeasScreen />}
              {route === 'calendar' && <CalendarScreen />}
            </motion.div>
          </AnimatePresence>}
        </main>
        <CoachAside />
      </div>
      <BottomNav />
      <CoachMobile />
      <PostEditor />
      <ToastBar />
      <Welcome />
    </div>
  )
}
