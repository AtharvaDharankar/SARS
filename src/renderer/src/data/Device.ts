export interface Device {
  id: string
  name: string
  type: 'usb' | 'ssd' | 'hdd'
  status: 'online' | 'offline'
  capacity: string
  used: string
  usedPercent: number
  rootPath?: string
  files?: import('./FileItem').FileItem[]
  filesLoaded?: boolean
  removable?: boolean
}
