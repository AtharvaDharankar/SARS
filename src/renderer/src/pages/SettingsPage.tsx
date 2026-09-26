import { CircuitBoard, HardDrive, Usb, Moon, Laptop } from 'lucide-react'
import ToggleSwitch from '../components/ToggleSwitch/ToggleSwitch'
import { useTheme } from '../context/ThemeContext'
import { useDevices } from '../context/useDevices'
import { Device } from '../data/Device'
import styles from './SettingsPage.module.css'

function getDeviceIcon(type: Device['type']): JSX.Element {
  switch (type) {
    case 'usb':
      return <Usb size={16} />
    case 'ssd':
      return <CircuitBoard size={16} />
    case 'hdd':
      return <HardDrive size={16} />
  }
}

function SettingsPage(): JSX.Element {
  const { theme, toggleTheme } = useTheme()
  const { devices } = useDevices()

  return (
    <div className={styles.settings}>
      <h1 className={styles.title}>Settings</h1>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>Appearance</div>
        <div className={styles.settingRow}>
          <div>
            <div className={styles.settingLabel} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Moon size={16} />
              Dark Mode
            </div>
            <div className={styles.settingDescription}>
              Toggle between clean white and dark monochromatic themes
            </div>
          </div>
          <ToggleSwitch isOn={theme === 'dark'} onToggle={toggleTheme} />
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>Connected Devices</div>
        <div className={styles.deviceList}>
          {devices.map((device) => (
            <div key={device.id} className={styles.deviceRow}>
              <div className={styles.deviceRowIcon}>{getDeviceIcon(device.type)}</div>
              <div className={styles.deviceRowInfo}>
                <div className={styles.deviceRowName}>{device.name}</div>
                <div className={styles.deviceRowMeta}>
                  {device.status === 'online'
                    ? `${device.used} used of ${device.capacity} (${device.usedPercent}%)`
                    : `Capacity: ${device.capacity}`}
                </div>
              </div>
              <div className={styles.deviceActions}>
                <span
                  className={`${styles.statusBadge} ${
                    device.status === 'online' ? styles.statusOnline : styles.statusOffline
                  }`}
                >
                  {device.status === 'online' ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>About</div>
        <div className={styles.aboutInfo}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <Laptop size={16} />
            <strong>Portable Cloud Server Desktop</strong>
          </div>
          <div>Version 1.0.0 (Phase 1 Frontend)</div>
          <div>Architecture: Electron + React + TypeScript</div>
          <div>Converts ordinary physical storage into personal, internet-accessible cloud storage.</div>
        </div>
      </div>
    </div>
  )
}

export default SettingsPage
