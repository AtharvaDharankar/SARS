import {
  Folder, FileText, ImageIcon, Video, Music, Archive, Code, File
} from 'lucide-react'
import { FileItem, formatFileSize } from '../../data/FileItem'
import styles from './FileCard.module.css'

interface FileCardProps {
  file: FileItem
  view: 'grid' | 'list'
  onClick: () => void
}

function getFileIcon(type: FileItem['type']): JSX.Element {
  const size = 20
  switch (type) {
    case 'folder': return <Folder size={size} />
    case 'document': return <FileText size={size} />
    case 'image': return <ImageIcon size={size} />
    case 'video': return <Video size={size} />
    case 'audio': return <Music size={size} />
    case 'archive': return <Archive size={size} />
    case 'code': return <Code size={size} />
    default: return <File size={size} />
  }
}

function FileCard({ file, view, onClick }: FileCardProps): JSX.Element {
  if (view === 'list') {
    return (
      <div
        className={styles.listCard}
        onClick={onClick}
      >
        <div className={styles.iconWrapper}>{getFileIcon(file.type)}</div>
        <div className={styles.listInfo}>
          <div className={styles.listName}>{file.name}</div>
        </div>
        <span className={styles.listSize}>{file.type === 'folder' ? '--' : formatFileSize(file.size)}</span>
        <span className={styles.listDate}>{file.modified}</span>
      </div>
    )
  }

  return (
    <div
      className={styles.card}
      onClick={onClick}
    >
      <div className={styles.iconWrapper}>{getFileIcon(file.type)}</div>
      <span className={styles.fileName}>{file.name}</span>
      <span className={styles.fileMeta}>{file.type === 'folder' ? `${file.children?.length || 0} items` : formatFileSize(file.size)}</span>
    </div>
  )
}

export default FileCard
