import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, FileText } from 'lucide-react'
import { FileItem } from '../../data/FileItem'
import styles from './FileViewer.module.css'

interface FileViewerProps {
  file: FileItem | null
  onClose: () => void
}

function FileViewer({ file, onClose }: FileViewerProps): JSX.Element {
  const [wordPreview, setWordPreview] = useState<{ path: string; paragraphs: string[]; error?: string } | null>(null)
  useEffect(() => {
    if (!file) return
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [file, onClose])

  const extension = file?.name.split('.').pop()?.toLowerCase() ?? ''
  const isPdf = extension === 'pdf'
  const isImage = file?.type === 'image'
  const isVideo = file?.type === 'video'
  const isDocx = extension === 'docx'
  const mediaUrl = file?.url ?? ''

  useEffect(() => {
    if (!file || !isDocx) return
    let cancelled = false
    window.deviceApi.readWord(file.path).then((xml) => {
      if (cancelled) return
      const doc = new DOMParser().parseFromString(xml, 'application/xml')
      const paragraphs = Array.from(doc.getElementsByTagName('w:p')).map((paragraph) =>
        Array.from(paragraph.getElementsByTagName('w:t')).map((node) => node.textContent ?? '').join('')
      )
      setWordPreview({ path: file.path, paragraphs })
    }).catch((error: Error) => { if (!cancelled) setWordPreview({ path: file.path, paragraphs: [], error: error.message || 'Could not read this document.' }) })
    return () => { cancelled = true }
  }, [file?.path, isDocx])

  const currentWordPreview = file && wordPreview?.path === file.path ? wordPreview : null
  const wordParagraphs = currentWordPreview?.paragraphs ?? []

  return <AnimatePresence>
    {file && <motion.div className={styles.backdrop} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section className={styles.window} onClick={(event) => event.stopPropagation()} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}>
        <header className={styles.toolbar}><div className={styles.heading}><FileText size={17} /><span>{file.name}</span></div><button className={styles.close} onClick={onClose} aria-label="Close viewer"><X size={18} /></button></header>
        {isImage ? <div className={styles.mediaStage}><img src={mediaUrl} alt={file.name} /></div> : isVideo ? <div className={styles.mediaStage}><video controls autoPlay src={mediaUrl} /></div> : isPdf ? <iframe className={styles.documentFrame} src={mediaUrl} title={file.name} /> : <div className={styles.wordScroll}><article className={styles.wordPage}><h1>{file.name.replace(/\.docx?$/i, '')}</h1>{currentWordPreview?.error ? <p className={styles.hint}>{currentWordPreview.error}</p> : isDocx && !currentWordPreview ? <p className={styles.hint}>Loading document…</p> : isDocx ? wordParagraphs.map((paragraph, index) => <p key={index}>{paragraph || '\u00a0'}</p>) : <p className={styles.hint}>Legacy .doc files cannot be rendered in the viewer. Use a .docx file to preview the document here.</p>}</article></div>}
      </motion.section>
    </motion.div>}
  </AnimatePresence>
}

export default FileViewer
