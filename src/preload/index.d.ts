import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: unknown
    deviceApi: {
      scanDevices: () => Promise<{
        id: string; name: string; type: 'usb' | 'ssd' | 'hdd'; status: 'online'; capacity: string; used: string; usedPercent: number; rootPath: string; removable: boolean;
        files: import('../renderer/src/data/FileItem').FileItem[]
      }[]>
      scanFiles: (rootPath: string) => Promise<import('../renderer/src/data/FileItem').FileItem[]>
      readWord: (path: string) => Promise<string>
    }
  }
}
