import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/theme.css'

// Apply the cached appearance before first paint so a light-theme user
// never sees a dark flash. App keeps this mirror in sync with the
// persisted setting.
try {
  const cached = localStorage.getItem('clipstack.theme.v1')
  const resolved =
    cached === 'light'
      ? 'light'
      : cached === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : 'dark'
  document.documentElement.dataset.theme = resolved
} catch {
  document.documentElement.dataset.theme = 'dark'
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
