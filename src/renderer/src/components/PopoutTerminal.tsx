import { useEffect, useState } from 'react'
import { PanelLeftOpen } from 'lucide-react'
import { seed } from '../terminalBus'
import TerminalPane from './TerminalPane'

/**
 * The page of a pop-out window (ADR 0050): one agent's terminal and a slim bar. The process runs on in
 * the terminal host; this window only shows it. "Back to Mission Control" (or closing the window) puts
 * the terminal back in its place in the main window.
 */
export default function PopoutTerminal({ id, title, mc }: { id: string; title: string; mc: boolean }) {
  const [ready, setReady] = useState(false)
  const [exitCode, setExitCode] = useState<number | null>(null)

  useEffect(() => {
    document.title = title
    void window.mc.attachPopout(id).then(({ history, exitCode }) => {
      seed(id, history, exitCode)
      if (exitCode !== undefined) setExitCode(exitCode)
      setReady(true)
    })
  }, [id, title])

  return (
    <div className="popout">
      <div className="popout-bar">
        <span className={`dot ${exitCode === null ? 'ready' : 'idle'}`} />
        <span className="strong ellipsis">{title}</span>
        {exitCode !== null && <span className="muted small">exited ({exitCode})</span>}
        <button className="btn btn-sm btn-ghost popout-back" title="Put this terminal back in the main window" onClick={() => window.mc.popIn(id)}>
          <PanelLeftOpen size={13} /> Back to Mission Control
        </button>
      </div>
      <div className="popout-term">{ready && <TerminalPane id={id} mc={mc} visible onExit={(code) => setExitCode(code)} />}</div>
    </div>
  )
}
