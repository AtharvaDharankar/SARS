import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Usb, HardDrive, CircuitBoard } from 'lucide-react'
import { useDevices } from '../../context/useDevices'
import { Device } from '../../data/Device'
import styles from './DeviceDropdown.module.css'

function getDeviceIcon(type: Device['type']): JSX.Element {
  switch (type) {
    case 'usb':
      return <Usb size={14} />
    case 'ssd':
      return <CircuitBoard size={14} />
    case 'hdd':
      return <HardDrive size={14} />
  }
}

function DeviceDropdown(): JSX.Element {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const {
    onlineDevices,
    activeDevice,
    setActiveDevice,
    hasOnlineDevices,
    isScanning
  } = useDevices()

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent): void => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleDeviceClick = (device: Device): void => {
    if (device.status === 'online') {
      setActiveDevice(device)
    }
    setIsOpen(false)
  }

  return (
    <div className={styles.dropdownWrapper} ref={dropdownRef}>
      <button className={styles.trigger} onClick={() => setIsOpen(!isOpen)}>
        <span
          className={`${styles.statusDot} ${hasOnlineDevices ? styles.online : styles.offline}`}
        />
        <span>{isScanning && !hasOnlineDevices ? 'Scanning ports…' : hasOnlineDevices && activeDevice ? activeDevice.name : 'No Devices Online'}</span>
        <ChevronDown
          size={12}
          className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className={styles.dropdown}
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
          >
            {onlineDevices.length > 0 && (
              <div className={styles.section}>
                <div className={styles.sectionLabel}>Online Devices ({onlineDevices.length})</div>
                {onlineDevices.map((device) => (
                  <button
                    key={device.id}
                    className={`${styles.deviceItem} ${activeDevice?.id === device.id ? styles.deviceActive : ''}`}
                    onClick={() => handleDeviceClick(device)}
                  >
                    <div className={styles.deviceIcon}>{getDeviceIcon(device.type)}</div>
                    <div className={styles.deviceInfo}>
                      <div className={styles.deviceName}>{device.name}</div>
                      <div className={styles.deviceMeta}>
                        {device.used} / {device.capacity}
                      </div>
                    </div>
                    <span className={`${styles.statusDot} ${styles.online}`} />
                  </button>
                ))}
              </div>
            )}

            {onlineDevices.length === 0 && (
              <div className={styles.noDevices}>{isScanning ? 'Scanning connected ports…' : 'No devices detected'}</div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default DeviceDropdown
