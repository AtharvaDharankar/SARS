import { ThemeProvider } from './context/ThemeContext'
import { DeviceProvider } from './context/DeviceContext'
import Layout from './components/Layout/Layout'

function App(): JSX.Element {
  return (
    <ThemeProvider>
      <DeviceProvider>
        <Layout />
      </DeviceProvider>
    </ThemeProvider>
  )
}

export default App
