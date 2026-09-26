import { useState, ReactNode, useMemo, useEffect, useCallback, useRef } from 'react'
import { Device } from '../data/Device'
import { DeviceContext } from './device-context'

export function DeviceProvider({ children }: { children: ReactNode }): JSX.Element {
  const [devices, setDevices] = useState<Device[]>([])
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const scanPromise = useRef<Promise<void> | null>(null)
  const activeDeviceIdRef = useRef<string | null>(null)
  const loadedFiles = useRef(new Map<string, import('../data/FileItem').FileItem[]>())
  const fileScans = useRef(new Set<string>())

  const loadDeviceFiles = useCallback(async (device: Device): Promise<void> => {
    if (loadedFiles.current.has(device.id) || fileScans.current.has(device.id)) return
    fileScans.current.add(device.id)
    if (activeDeviceIdRef.current === device.id) setIsLoadingFiles(true)
    try {
      const files = await window.deviceApi.scanFiles(device.rootPath ?? device.id)
      loadedFiles.current.set(device.id, files)
      setDevices((previous) => previous.map((item) => item.id === device.id ? { ...item, files, filesLoaded: true } : item))
    } catch (error) {
      console.error(`Could not read files from ${device.name}`, error)
    } finally {
      fileScans.current.delete(device.id)
      if (activeDeviceIdRef.current === device.id) setIsLoadingFiles(false)
    }
  }, [])

  const refreshDevices = useCallback((): Promise<void> => {
    if (scanPromise.current) return scanPromise.current
    setIsScanning(true)
    const currentScan = window.deviceApi.scanDevices()
      .then((result) => {
        const found = result as Device[]
        const selectedId = activeDeviceIdRef.current && found.some((device) => device.id === activeDeviceIdRef.current)
          ? activeDeviceIdRef.current
          : found[0]?.id ?? null
        activeDeviceIdRef.current = selectedId
        setDevices(found.map((device) => {
          const files = loadedFiles.current.get(device.id)
          return files ? { ...device, files, filesLoaded: true } : device
        }))
        setActiveDeviceId(selectedId)
        const selected = found.find((device) => device.id === selectedId)
        if (selected) void loadDeviceFiles(selected)
        const connectedIds = new Set(found.map((device) => device.id))
        loadedFiles.current = new Map([...loadedFiles.current].filter(([id]) => connectedIds.has(id)))
      })
      .catch((error: unknown) => { console.error('Could not scan connected devices', error) })
      .finally(() => {
        setIsScanning(false)
        scanPromise.current = null
      })
    scanPromise.current = currentScan
    return currentScan
  }, [loadDeviceFiles])

  useEffect(() => {
    void refreshDevices()
    const timer = window.setInterval(() => void refreshDevices(), 10000)
    return () => window.clearInterval(timer)
  }, [refreshDevices])

  const onlineDevices = useMemo(() => devices.filter((d) => d.status === 'online'), [devices])
  const offlineDevices = useMemo(() => devices.filter((d) => d.status === 'offline'), [devices])
  const hasOnlineDevices = onlineDevices.length > 0

  const activeDevice = useMemo(() => {
    if (!activeDeviceId) return onlineDevices[0] || null
    return devices.find((d) => d.id === activeDeviceId && d.status === 'online') || onlineDevices[0] || null
  }, [devices, activeDeviceId, onlineDevices])

  const setActiveDevice = (device: Device | null): void => {
    activeDeviceIdRef.current = device?.id ?? null
    setActiveDeviceId(device ? device.id : null)
    if (device) void loadDeviceFiles(device)
  }

  return (
    <DeviceContext.Provider
      value={{
        devices,
        activeDevice,
        setActiveDevice,
        hasOnlineDevices,
        onlineDevices,
        offlineDevices,
        refreshDevices,
        isScanning,
        isLoadingFiles
      }}
    >
      {children}
    </DeviceContext.Provider>
  )
}
