import { app, shell, BrowserWindow, ipcMain, protocol, net } from 'electron'
import { readdir, stat } from 'fs/promises'
import { existsSync, readFileSync, readdirSync, statfsSync } from 'fs'
import { basename, extname, join, relative, resolve, isAbsolute } from 'path'
import { pathToFileURL } from 'url'
import { execFileSync } from 'child_process'
import * as yauzl from 'yauzl'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

protocol.registerSchemesAsPrivileged([{ scheme: 'portable-file', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }])
let knownMountedPaths: string[] = []

interface ScannedFile {
  id: string
  name: string
  type: 'folder' | 'document' | 'image' | 'video' | 'audio' | 'archive' | 'code' | 'other'
  size: string
  modified: string
  path: string
  url?: string
  children?: ScannedFile[]
}

interface ScannedDevice {
  id: string
  name: string
  type: 'usb' | 'ssd' | 'hdd'
  status: 'online'
  capacity: string
  used: string
  usedPercent: number
  rootPath: string
  removable: boolean
  files: ScannedFile[]
}

interface MountedRoot {
  path: string
  name: string
  removable?: boolean
}

function getMountedRoots(): MountedRoot[] {
  const scriptPath = app.isPackaged
    ? join(process.resourcesPath, 'device_scanner.py')
    : join(app.getAppPath(), 'src', 'main', 'device_scanner.py')
  const pythonLaunchers = process.platform === 'win32'
    ? [{ command: 'python.exe', args: [scriptPath] }, { command: 'py.exe', args: ['-3', scriptPath] }]
    : [{ command: 'python3', args: [scriptPath] }, { command: 'python', args: [scriptPath] }]
  for (const launcher of pythonLaunchers) {
    try {
      const output = execFileSync(launcher.command, launcher.args, { encoding: 'utf8', timeout: 8000, windowsHide: true })
      const result = JSON.parse(output) as { path: string; name: string; removable?: boolean }[]
      if (Array.isArray(result)) return result.filter((device) => device.path && device.name)
    } catch { /* try another Python launcher or use the native scanner below */ }
  }
  return getMountedRootsNative()
}

function getMountedRootsNative(): MountedRoot[] {
  if (process.platform === 'win32') {
    const systemDrive = (process.env.SystemDrive || 'C:').toLowerCase()
    try {
      const output = execFileSync('powershell.exe', ['-NoProfile', '-Command', '[System.IO.DriveInfo]::GetDrives() | Where-Object { $_.IsReady } | Select-Object Name,VolumeLabel,DriveType | ConvertTo-Json -Compress'], { encoding: 'utf8', timeout: 8000 })
      const values: { Name: string; VolumeLabel?: string; DriveType: number }[] = JSON.parse(output || '[]')
      return (Array.isArray(values) ? values : [values])
        .filter((drive) => /^[A-Z]:\\$/i.test(drive.Name) && drive.Name.slice(0, 2).toLowerCase() !== systemDrive && existsSync(drive.Name))
        .map((drive) => ({ path: drive.Name, name: drive.VolumeLabel?.trim() || `${drive.Name.slice(0, 2)} Drive`, removable: drive.DriveType === 2 }))
    } catch { return [] }
  }
  if (process.platform === 'linux') {
    try {
      return readFileSync('/proc/self/mounts', 'utf8').split('\n').flatMap((line) => {
        const fields = line.split(' ')
        const mountPath = fields[1]?.replace(/\\040/g, ' ')
        if (!mountPath || !['/media/', '/mnt/', '/run/media/'].some((prefix) => mountPath.startsWith(prefix))) return []
        return [{ path: mountPath, name: basename(mountPath) || mountPath }]
      })
    } catch { return [] }
  }
  const candidates = ['/Volumes']
  const roots: { path: string; name: string }[] = []
  for (const base of candidates) {
    if (!existsSync(base)) continue
    try {
      const entries = readdirSync(base, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        if (process.platform === 'darwin' && /^Macintosh HD(?:\s*-\s*Data)?$/i.test(entry.name)) continue
        const first = join(base, entry.name)
        roots.push({ path: first, name: entry.name })
      }
    } catch { /* ignore unavailable mount points */ }
  }
  return roots
}

async function scanDevice(rootPath: string, name: string, includeFiles = false): Promise<ScannedDevice | null> {
  let total = 0
  const classify = (filename: string): ScannedFile['type'] => {
    const ext = extname(filename).toLowerCase()
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.heic', '.tif', '.tiff'].includes(ext)) return 'image'
    if (['.mp4', '.mov', '.mkv', '.avi', '.webm', '.m4v', '.mpeg'].includes(ext)) return 'video'
    if (['.mp3', '.wav', '.aac', '.flac', '.ogg', '.m4a'].includes(ext)) return 'audio'
    if (['.zip', '.rar', '.7z', '.tar', '.gz'].includes(ext)) return 'archive'
    if (['.ts', '.tsx', '.js', '.jsx', '.css', '.html', '.py', '.json', '.java', '.c', '.cpp', '.rs'].includes(ext)) return 'code'
    if (['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.md', '.rtf', '.odt'].includes(ext)) return 'document'
    return 'other'
  }
  const walk = async (dir: string, depth: number): Promise<ScannedFile[]> => {
    if (depth > 12 || total > 15000) return []
    let entries
    try { entries = await readdir(dir, { withFileTypes: true }) } catch { return [] }
    const files: ScannedFile[] = []
    const safeEntries = entries.filter((entry) => !entry.name.startsWith('$') && entry.name !== 'System Volume Information' && entry.name !== 'node_modules' && !entry.isSymbolicLink())
    const nodes: { name: string; directory: boolean; path: string; size: number; modified: Date }[] = []
    for (let offset = 0; offset < safeEntries.length && total < 15000; offset += 8) {
      const batch = safeEntries.slice(offset, offset + 8)
      const results = await Promise.all(batch.map(async (entry) => {
        const fullPath = resolve(dir, entry.name)
        const childPath = relative(resolve(rootPath), fullPath)
        if (childPath.startsWith('..') || resolve(childPath) === childPath) return null
        try {
          const info = await stat(fullPath)
          total++
          return { name: entry.name, directory: entry.isDirectory(), path: fullPath, size: info.size, modified: info.mtime }
        } catch { return null }
      }))
      nodes.push(...results.filter((node): node is NonNullable<typeof node> => node !== null))
    }
    for (const node of nodes) {
      const type = node.directory ? 'folder' : classify(node.name)
      const file: ScannedFile = { id: node.path, name: node.name, type, size: node.directory ? '' : `${node.size}`, modified: node.modified.toISOString(), path: node.path }
      if (node.directory) file.children = await walk(node.path, depth + 1)
      else file.url = `portable-file://local/?path=${encodeURIComponent(node.path)}`
      files.push(file)
    }
    return files.sort((a, b) => a.type === 'folder' && b.type !== 'folder' ? -1 : b.type === 'folder' && a.type !== 'folder' ? 1 : a.name.localeCompare(b.name))
  }
  try {
    const usage = statfsSync(rootPath)
    const capacity = usage.blocks * usage.bsize
    const free = usage.bfree * usage.bsize
    const used = capacity - free
    const format = (bytes: number): string => `${(bytes / 1024 ** 3).toFixed(1)} GB`
    return { id: rootPath, name, type: 'usb', status: 'online', capacity: format(capacity), used: format(used), usedPercent: capacity ? Math.round(used / capacity * 100) : 0, rootPath, removable: false, files: includeFiles ? await walk(rootPath, 0) : [] }
  } catch { return null }
}

async function scanDevices(): Promise<ScannedDevice[]> {
  const roots = getMountedRoots().sort((a, b) => Number(Boolean(b.removable)) - Number(Boolean(a.removable)))
  knownMountedPaths = roots.map((device) => device.path)
  const devices = (await Promise.all(roots.map(async ({ path, name, removable }) => {
    const device = await scanDevice(path, name)
    return device ? { ...device, removable: Boolean(removable) } : null
  }))).filter((device): device is ScannedDevice => device !== null)
  knownMountedPaths = devices.map((device) => device.rootPath)
  return devices
}

async function scanDeviceFiles(rootPath: string): Promise<ScannedFile[]> {
  if (!knownMountedPaths.includes(rootPath)) return []
  const device = await scanDevice(rootPath, basename(rootPath) || rootPath, true)
  return device?.files ?? []
}

function readWordDocument(filePath: string): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    yauzl.open(filePath, { lazyEntries: true }, (openError, zip) => {
      if (openError || !zip) { reject(openError ?? new Error('Could not open document')); return }
      let settled = false
      zip.on('error', (error) => { if (!settled) { settled = true; reject(error) } })
      zip.on('entry', (entry) => {
        if (entry.fileName !== 'word/document.xml') { zip.readEntry(); return }
        zip.openReadStream(entry, (streamError, stream) => {
          if (streamError || !stream) { settled = true; reject(streamError ?? new Error('Could not read document')); zip.close(); return }
          const chunks: Buffer[] = []
          let byteCount = 0
          stream.on('data', (chunk: Buffer) => {
            byteCount += chunk.length
            if (byteCount > 20 * 1024 * 1024) { stream.destroy(new Error('Document is too large to preview')); return }
            chunks.push(chunk)
          })
          stream.on('error', (error) => { if (!settled) { settled = true; reject(error) } zip.close() })
          stream.on('end', () => { if (!settled) { settled = true; resolvePromise(Buffer.concat(chunks).toString('utf8')) } zip.close() })
        })
      })
      zip.on('end', () => { if (!settled) { settled = true; reject(new Error('This Word document has no readable text content')) } })
      zip.readEntry()
    })
  })
}

function createWindow(): void {
  // Create the browser window with custom frameless chrome
  const mainWindow = new BrowserWindow({
    width: 1040,
    height: 720,
    minWidth: 860,
    minHeight: 560,
    show: false,
    frame: false,
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // Window control IPC handlers
  ipcMain.on('window-minimize', () => {
    mainWindow.minimize()
  })

  ipcMain.on('window-maximize', () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow.maximize()
    }
  })

  ipcMain.on('window-close', () => {
    mainWindow.close()
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.whenReady().then(() => {
  ipcMain.handle('files:read-word', async (_event, requestedPath: string) => {
    if (typeof requestedPath !== 'string' || !isAbsolute(requestedPath)) throw new Error('Invalid document path')
    const filePath = resolve(requestedPath)
    const isMounted = knownMountedPaths.some((root) => {
      const rel = relative(resolve(root), filePath)
      return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
    })
    if (!isMounted) throw new Error('Document is no longer available on a connected device')
    return readWordDocument(filePath)
  })
  protocol.handle('portable-file', (request) => {
    const target = new URL(request.url).searchParams.get('path')
    if (!target || !isAbsolute(target)) return new Response('Not found', { status: 404 })
    const safeTarget = resolve(target)
    const isMounted = knownMountedPaths.some((root) => {
      const rel = relative(resolve(root), safeTarget)
      return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
    })
    if (!isMounted) return new Response('Not found', { status: 404 })
    return net.fetch(pathToFileURL(safeTarget).href)
  })
  ipcMain.handle('devices:scan', scanDevices)
  ipcMain.handle('devices:files', (_event, rootPath: string) => scanDeviceFiles(rootPath))
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.portablecloud.app')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
