import { useEffect, useRef, useState } from 'react'
import { ImageIcon } from 'lucide-react'
import { Photo } from '../../data/Photo'
import styles from './PhotoCard.module.css'

const visibilityCallbacks = new Map<Element, (visible: boolean) => void>()
const photoObserver = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
  for (const entry of entries) visibilityCallbacks.get(entry.target)?.(entry.isIntersecting)
}, { rootMargin: '500px' })

interface PhotoCardProps {
  photo: Photo
  onClick: () => void
}

function PhotoCard({ photo, onClick }: PhotoCardProps): JSX.Element {
  const cardRef = useRef<HTMLButtonElement>(null)
  const [nearViewport, setNearViewport] = useState(() => photoObserver === null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    const card = cardRef.current
    if (!card || !photoObserver) return
    visibilityCallbacks.set(card, setNearViewport)
    photoObserver.observe(card)
    return () => {
      photoObserver.unobserve(card)
      visibilityCallbacks.delete(card)
    }
  }, [])

  return (
    <button
      type="button"
      ref={cardRef}
      className={styles.card}
      onClick={onClick}
      aria-label={`Open ${photo.name}`}
    >
      {nearViewport && !error && (
        <img
          className={styles.image}
          src={photo.thumbnail}
          alt={photo.name}
          style={{ opacity: loaded ? 1 : 0 }}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          loading="lazy"
          decoding="async"
          fetchPriority="low"
          draggable={false}
        />
      )}
      {error && (
        <div className={styles.placeholder}>
          <ImageIcon size={24} />
        </div>
      )}
      {!loaded && !error && (
        <div className={`${styles.placeholder} ${styles.skeleton}`} />
      )}
      <div className={styles.overlay}>
        <div className={styles.photoName}>{photo.name}</div>
        <div className={styles.photoMeta}>{photo.size}</div>
      </div>
    </button>
  )
}

export default PhotoCard
