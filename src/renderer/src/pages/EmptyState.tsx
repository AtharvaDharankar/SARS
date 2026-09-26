import { motion } from 'framer-motion'
import { CloudOff, Settings } from 'lucide-react'
import styles from './EmptyState.module.css'

interface EmptyStateProps {
  onGoToSettings?: () => void
}

function EmptyState({ onGoToSettings }: EmptyStateProps): JSX.Element {
  return (
    <div className={styles.emptyState}>
      <motion.div
        className={styles.iconWrapper}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      >
        <CloudOff size={36} strokeWidth={1.5} />
      </motion.div>
      <motion.h2
        className={styles.title}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.05 }}
      >
        No Devices Online
      </motion.h2>
      <motion.p
        className={styles.subtitle}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.1 }}
      >
        Connect a portable cloud storage drive (USB, SSD, HDD) to access your files and photos.
      </motion.p>
      {onGoToSettings && (
        <motion.button
          className={styles.actionBtn}
          onClick={onGoToSettings}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.15 }}
        >
          <Settings size={14} />
          Manage Devices in Settings
        </motion.button>
      )}
    </div>
  )
}

export default EmptyState
