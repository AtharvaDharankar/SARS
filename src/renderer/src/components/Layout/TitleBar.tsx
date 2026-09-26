import { Minus, Square, X, Cloud, RefreshCw } from 'lucide-react'
import DeviceDropdown from '../DeviceDropdown/DeviceDropdown'
import { useDevices } from '../../context/useDevices'
import styles from './TitleBar.module.css'

function TitleBar(): JSX.Element {
  const { refreshDevices, isScanning } = useDevices()
  const handleMinimize = (): void => {
    window.electron?.ipcRenderer.send('window-minimize')
  }
  const handleMaximize = (): void => {
    window.electron?.ipcRenderer.send('window-maximize')
  }
  const handleClose = (): void => {
    window.electron?.ipcRenderer.send('window-close')
  }

  return (
    <div className={styles.titleBar}>
      <div className={styles.appTitle}>
        <Cloud size={14} />
        Portable Cloud
      </div>
      <div className={styles.rightSection}>
        <button className={styles.scanButton} onClick={() => void refreshDevices()} disabled={isScanning} aria-label="Scan every port for storage devices" title="Scan every port for storage devices">
          <RefreshCw size={13} className={isScanning ? styles.scanIconSpinning : ''} />
          <span>{isScanning ? 'Scanning' : 'Scan'}</span>
        </button>
        <DeviceDropdown />
        <div className={styles.windowControls}>
          <button className={styles.windowBtn} onClick={handleMinimize}>
            <Minus size={14} />
          </button>
          <button className={styles.windowBtn} onClick={handleMaximize}>
            <Square size={10} />
          </button>
          <button className={`${styles.windowBtn} ${styles.windowBtnClose}`} onClick={handleClose}>
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default TitleBar
