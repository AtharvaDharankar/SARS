import { useMemo, useState } from 'react'
import { Play, X } from 'lucide-react'
import styles from './VideosPage.module.css'
import { useDevices } from '../context/useDevices'
import { FileItem } from '../data/FileItem'

function findVideos(items: FileItem[]): { id: string; name: string; date: string; url: string }[] {
  return items.flatMap((file) => [...(file.type === 'video' && file.url ? [{ id: file.id, name: file.name, date: file.modified, url: file.url }] : []), ...(file.children ? findVideos(file.children) : [])])
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

function VideosPage(): JSX.Element {
  const { activeDevice, isLoadingFiles } = useDevices()
  const videos = useMemo(() => findVideos(activeDevice?.files ?? []), [activeDevice?.files])
  const [active, setActive] = useState<(typeof videos)[number] | null>(null)
  return <div>
    <header className={styles.header}><h1 className={styles.title}>Videos <span>{videos.length} videos</span></h1></header>
    {isLoadingFiles && videos.length === 0 ? <div className={styles.grid}>{Array.from({ length: 6 }, (_, index) => <div className={`${styles.cardSkeleton} ${styles.skeleton}`} key={index} />)}</div> : videos.length === 0 && <div className={styles.empty}>No videos found on this device.</div>}
    <div className={styles.grid}>{videos.map((video) => <button className={styles.card} key={video.id} onClick={() => setActive(video)}>
      <div className={styles.poster}><video src={video.url} preload="none" muted /><span className={styles.play}><Play size={20} fill="currentColor" /></span></div>
      <div className={styles.caption}><strong>{video.name}</strong><span>{new Date(video.date).toLocaleDateString()}</span></div>
    </button>)}</div>
    {active && <div className={styles.backdrop} onClick={() => setActive(null)}><button className={styles.close} onClick={() => setActive(null)} aria-label="Close video"><X size={20} /></button><video className={styles.player} src={active.url} controls autoPlay onClick={(event) => event.stopPropagation()} />
      <div className={styles.videoInfo}>{active.name}</div></div>}
  </div>
}

export default VideosPage
