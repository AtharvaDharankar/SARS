import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import TitleBar from './TitleBar'
import Sidebar, { Page } from './Sidebar'
import FilesPage from '../../pages/FilesPage'
import PhotosPage from '../../pages/PhotosPage'
import VideosPage from '../../pages/VideosPage'
import SettingsPage from '../../pages/SettingsPage'
import EmptyState from '../../pages/EmptyState'
import { useDevices } from '../../context/useDevices'
import styles from './Layout.module.css'

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 }
}

function Layout(): JSX.Element {
  const [activePage, setActivePage] = useState<Page>('files')
  const { hasOnlineDevices } = useDevices()

  const renderPage = (): JSX.Element => {
    if (activePage === 'settings') {
      return <SettingsPage />
    }

    if (!hasOnlineDevices) {
      return <EmptyState onGoToSettings={() => setActivePage('settings')} />
    }

    switch (activePage) {
      case 'files':
        return <FilesPage />
      case 'photos':
        return <PhotosPage />
      case 'videos':
        return <VideosPage />
      default:
        return <FilesPage />
    }
  }

  return (
    <div className={styles.layout}>
      <TitleBar />
      <div className={styles.body}>
        <Sidebar activePage={activePage} onPageChange={setActivePage} />
        <main className={styles.content}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage === 'settings' ? 'settings' : hasOnlineDevices ? activePage : 'empty'}
              className={styles.pageWrapper}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

export default Layout
