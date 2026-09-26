import { formatFileSize } from './FileItem'

export interface Photo {
  id: string
  name: string
  url: string
  thumbnail: string
  width: number
  height: number
  size: string
  date: string
}

export function filesToPhotos(files: import('./FileItem').FileItem[]): Photo[] {
  const results: Photo[] = []
  const visit = (items: import('./FileItem').FileItem[]): void => {
    for (const file of items) {
      if (file.type === 'image' && file.url) results.push({ id: file.id, name: file.name, url: file.url, thumbnail: file.url, width: 0, height: 0, size: formatFileSize(file.size), date: file.modified })
      if (file.children) visit(file.children)
    }
  }
  visit(files)
  return results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}
