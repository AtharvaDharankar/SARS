import { useState, useMemo, useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { LayoutGrid, List } from 'lucide-react'
import Breadcrumb from '../components/Breadcrumb/Breadcrumb'
import FileCard from '../components/FileCard/FileCard'
import { FileItem } from '../data/FileItem'
import FileViewer from '../components/FileViewer/FileViewer'
import { useDevices } from '../context/useDevices'
import styles from './FilesPage.module.css'

const emptyFolderPath: string[] = []
const initialFileBatch = 200

function FilesPage(): JSX.Element {
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [openedFile, setOpenedFile] = useState<FileItem | null>(null)
  const { activeDevice, isLoadingFiles } = useDevices()
  const [navigation, setNavigation] = useState<{ deviceId: string | null; folders: string[] }>({ deviceId: null, folders: [] })
  const [visibleState, setVisibleState] = useState({ key: '', count: initialFileBatch })
  const loadMoreRef = useRef<HTMLDivElement>(null)

  const folderNames = navigation.deviceId === activeDevice?.id ? navigation.folders : emptyFolderPath
  const pathStack = useMemo(() => {
    if (!activeDevice) return []
    const levels = [{ name: activeDevice.name, items: activeDevice.files ?? [] }]
    let items = levels[0].items
    for (const name of folderNames) {
      const folder = items.find((item) => item.name === name && item.type === 'folder')
      if (!folder?.children) break
      levels.push({ name: folder.name, items: folder.children })
      items = folder.children
    }
    return levels
  }, [activeDevice, folderNames])

  const currentLevel = pathStack[pathStack.length - 1] ?? { name: 'No device', items: [] as FileItem[] }
  const breadcrumbPath = useMemo(() => pathStack.map((p) => p.name), [pathStack])
  const listKey = `${activeDevice?.id ?? 'none'}:${breadcrumbPath.join('/')}`
  const visibleCount = visibleState.key === listKey ? visibleState.count : initialFileBatch
  const visibleItems = useMemo(() => currentLevel.items.slice(0, visibleCount), [currentLevel.items, visibleCount])

  useEffect(() => {
    const sentinel = loadMoreRef.current
    if (!sentinel || visibleCount >= currentLevel.items.length) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisibleState((previous) => ({ key: listKey, count: Math.min((previous.key === listKey ? previous.count : initialFileBatch) + initialFileBatch, currentLevel.items.length) }))
      }
    }, { rootMargin: '700px 0px' })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [listKey, visibleCount, currentLevel.items.length])

  const handleFileClick = (file: FileItem): void => {
    if (file.type === 'folder' && file.children) {
      if (activeDevice) setNavigation({ deviceId: activeDevice.id, folders: [...folderNames, file.name] })
    } else if (['image', 'video'].includes(file.type) || /\.(pdf|docx?)$/i.test(file.name)) {
      setOpenedFile(file)
    }
  }

  const handleBreadcrumbNavigate = (index: number): void => {
    if (activeDevice) setNavigation({ deviceId: activeDevice.id, folders: folderNames.slice(0, index) })
  }

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>Files</h1>
        <div className={styles.actions}>
          <button
            className={`${styles.viewBtn} ${view === 'grid' ? styles.viewBtnActive : ''}`}
            onClick={() => setView('grid')}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            className={`${styles.viewBtn} ${view === 'list' ? styles.viewBtnActive : ''}`}
            onClick={() => setView('list')}
          >
            <List size={16} />
          </button>
        </div>
      </div>

      {activeDevice && <Breadcrumb path={breadcrumbPath} onNavigate={handleBreadcrumbNavigate} />}

      <AnimatePresence mode="wait">
        <motion.div
          key={breadcrumbPath.join('/')}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.15 }}
        >
          {view === 'list' && (
            <div className={styles.listHeader}>
              <span className={styles.listHeaderName}>Name</span>
              <span className={styles.listHeaderSize}>Size</span>
              <span className={styles.listHeaderDate}>Modified</span>
            </div>
          )}

          <div className={view === 'grid' ? styles.grid : styles.list}>
            {activeDevice && currentLevel.items.length === 0 && (isLoadingFiles
              ? Array.from({ length: 8 }, (_, index) => <div key={index} className={view === 'grid' ? styles.fileSkeleton : styles.fileSkeletonRow}><span /><span /><span /></div>)
              : <div className={styles.empty}>{currentLevel.name === activeDevice.name ? 'No files found on this device.' : 'This folder is empty.'}</div>)}
            {visibleItems.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                view={view}
                onClick={() => handleFileClick(file)}
              />
            ))}
          </div>
          {visibleCount < currentLevel.items.length && <div ref={loadMoreRef} className={styles.moreSkeleton} aria-hidden="true"><span /><span /><span /></div>}
        </motion.div>
      </AnimatePresence>
      <FileViewer file={openedFile} onClose={() => setOpenedFile(null)} />
    </div>
  )
}

export default FilesPage
