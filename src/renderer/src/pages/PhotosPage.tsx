import { useState, useMemo, useEffect, useRef } from 'react'
import PhotoCard from '../components/PhotoCard/PhotoCard'
import Lightbox from '../components/Lightbox/Lightbox'
import { filesToPhotos } from '../data/Photo'
import { useDevices } from '../context/useDevices'
import styles from './PhotosPage.module.css'

const initialPhotoBatch = 120

function PhotosPage(): JSX.Element {
  const [lightboxIndex, setLightboxIndex] = useState(-1)
  const { activeDevice, isLoadingFiles } = useDevices()
  const [visibleState, setVisibleState] = useState({ key: '', count: initialPhotoBatch })
  const loadMoreRef = useRef<HTMLDivElement>(null)
  const photos = useMemo(() => filesToPhotos(activeDevice?.files ?? []), [activeDevice?.files])
  const photoIndexes = useMemo(() => new Map(photos.map((photo, index) => [photo.id, index])), [photos])
  const collectionKey = `${activeDevice?.id ?? 'none'}:${photos.length}`
  const visibleCount = visibleState.key === collectionKey ? visibleState.count : initialPhotoBatch
  const visiblePhotos = useMemo(() => photos.slice(0, visibleCount), [photos, visibleCount])

  const groupedPhotos = useMemo(() => {
    const groups: Record<string, typeof photos> = {}
    for (const photo of visiblePhotos) {
      const dateKey = new Date(photo.date).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
      if (!groups[dateKey]) groups[dateKey] = []
      groups[dateKey].push(photo)
    }
    return groups
  }, [visiblePhotos])

  useEffect(() => {
    const sentinel = loadMoreRef.current
    if (!sentinel || visibleCount >= photos.length) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisibleState((previous) => ({ key: collectionKey, count: Math.min((previous.key === collectionKey ? previous.count : initialPhotoBatch) + initialPhotoBatch, photos.length) }))
      }
    }, { rootMargin: '700px 0px' })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [collectionKey, visibleCount, photos.length])

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>
          Photos
          <span className={styles.photoCount}>{photos.length} photos</span>
        </h1>
      </div>

      {isLoadingFiles && photos.length === 0 ? <div className={styles.photoGrid}>{Array.from({ length: 8 }, (_, index) => <div key={index} className={`${styles.loadingCard} ${styles.skeleton}`} />)}</div> : photos.length === 0 && <div className={styles.empty}>No photos found on this device.</div>}

      {Object.entries(groupedPhotos).map(([date, dayPhotos]) => (
        <div key={date} className={styles.dateGroup}>
          <div className={styles.dateLabel}>{date}</div>
          <div className={styles.photoGrid}>
            {dayPhotos.map((photo) => {
              const globalIndex = photoIndexes.get(photo.id) ?? 0
              return (
                <PhotoCard
                  key={photo.id}
                  photo={photo}
                  onClick={() => setLightboxIndex(globalIndex)}
                />
              )
            })}
          </div>
        </div>
      ))}

      {visibleCount < photos.length && <div ref={loadMoreRef} className={styles.loadMore} aria-hidden="true"><div className={styles.loadingCard} /><div className={styles.loadingCard} /><div className={styles.loadingCard} /></div>}

      <Lightbox
        photos={photos}
        currentIndex={lightboxIndex}
        isOpen={lightboxIndex >= 0}
        onClose={() => setLightboxIndex(-1)}
        onNavigate={setLightboxIndex}
      />
    </div>
  )
}

export default PhotosPage
