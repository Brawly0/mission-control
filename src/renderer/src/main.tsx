import { createRoot } from 'react-dom/client'
import './styles.css'
import './organize.css'
import './tasks.css'
import './automation.css'
import './chains.css'
import './identity.css'
import './spend.css'
import './ui2.css'
import './dashboard.css'
import './vault.css'
import './skills.css'
import './promptStudio.css'
import './inbox.css'
import './agents.css'
import './codex.css'
import './workspace.css'
import './art.css'
import './aura.css'
import App from './App'
import PopoutTerminal from './components/PopoutTerminal'
import { ToastProvider } from './toast'

// A pop-out window (ADR 0050) loads this page with ?popout=<terminal id> and shows only that terminal.
const params = new URLSearchParams(location.search)
const popout = params.get('popout')
if (popout) document.documentElement.dataset.theme = params.get('theme') === 'light' ? 'light' : 'dark'

// No StrictMode: its double-mount would create and dispose each xterm instance,
// dropping the first output of every terminal.
createRoot(document.getElementById('root')!).render(
  popout ? (
    <PopoutTerminal id={popout} title={params.get('title') || 'Terminal'} mc={params.get('mc') === '1'} />
  ) : (
    <ToastProvider>
      <App />
    </ToastProvider>
  )
)
