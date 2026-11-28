import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { profile } from './data/portfolio'
import 'lenis/dist/lenis.css'
import './index.css'

document.title = `${profile.name} — ${profile.role}`

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
