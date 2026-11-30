import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles/index.css'
import './styles/pages.css'
import App from './App.jsx'
import { Router } from './routes/router.jsx'
import { SessionProvider } from './context/session.jsx'
import { LocationProvider } from './context/location.jsx'
import { ToastProvider } from './components/Toast.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SessionProvider>
      <LocationProvider>
        <Router>
          <ToastProvider>
            <App />
          </ToastProvider>
        </Router>
      </LocationProvider>
    </SessionProvider>
  </StrictMode>,
)
