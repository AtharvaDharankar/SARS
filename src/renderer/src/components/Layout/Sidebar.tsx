import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FolderOpen, Image, Video, Settings } from 'lucide-react'
import styles from './Sidebar.module.css'

export type Page = 'files' | 'photos' | 'videos' | 'settings'

interface SidebarProps {
  activePage: Page
  onPageChange: (page: Page) => void
}

const navItems: { id: Page; icon: typeof FolderOpen; label: string }[] = [
  { id: 'files', icon: FolderOpen, label: 'Files' },
  { id: 'photos', icon: Image, label: 'Photos' },
  { id: 'videos', icon: Video, label: 'Videos' }
]

const bottomItems: { id: Page; icon: typeof Settings; label: string }[] = [
  { id: 'settings', icon: Settings, label: 'Settings' }
]

function Sidebar({ activePage, onPageChange }: SidebarProps): JSX.Element {
  const [tooltip, setTooltip] = useState<{ label: string; y: number } | null>(null)

  const handleMouseEnter = (label: string, e: React.MouseEvent): void => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    setTooltip({ label, y: rect.top + rect.height / 2 - 12 })
  }

  const handleMouseLeave = (): void => {
    setTooltip(null)
  }

  const renderItem = (item: { id: Page; icon: typeof FolderOpen; label: string }): JSX.Element => {
    const Icon = item.icon
    const isActive = activePage === item.id
    return (
      <button
        key={item.id}
        className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
        onClick={() => onPageChange(item.id)}
        onMouseEnter={(e) => handleMouseEnter(item.label, e)}
        onMouseLeave={handleMouseLeave}
      >
        {isActive && (
          <motion.div
            className={styles.activeIndicator}
            layoutId="sidebarIndicator"
            transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          />
        )}
        <Icon size={20} strokeWidth={1.5} />
      </button>
    )
  }

  return (
    <nav className={styles.sidebar}>
      <div className={styles.navItems}>{navItems.map(renderItem)}</div>
      <div className={styles.bottomItems}>{bottomItems.map(renderItem)}</div>

      <AnimatePresence>
        {tooltip && (
          <motion.div
            className={styles.tooltip}
            style={{ top: tooltip.y }}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            transition={{ duration: 0.12 }}
          >
            {tooltip.label}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

export default Sidebar
