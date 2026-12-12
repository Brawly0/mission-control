import { BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import { APP_ICON } from './appIdentity'
import { ptyTaps } from './terminals'
import { getMainWindow, sendToWindow } from './window'

/**
 * Pop-out terminals (ADR 0050): one agent's terminal in its own window, to move anywhere (another screen).
 * The process stays where it is, in the terminal host; only the view moves. Every terminal's recent output is
 * kept here (capped like the renderer's terminalBus), so a window opened later starts with the scrollback.
 * A pop-out gets output only after it attached, and its attach reply carries everything before that: no gap,
 * no repeat. While a terminal is popped out the main window shows a placeholder and doesn't type into it.
 */

const HISTORY_CHARS = 300_000
const history = new Map<string, string>()
const exited = new Map<string, number>()
const windows = new Map<string, BrowserWindow>()
const attached = new Set<string>()
const watched = new WeakSet<BrowserWindow>()

ptyTaps.add({
  data: (id, data) => {
    const next = (history.get(id) ?? '') + data
    const cut = next.length > HISTORY_CHARS ? next.indexOf('\n', next.length - HISTORY_CHARS) + 1 : 0
    history.set(id, cut > 0 ? next.slice(cut) : next)
    if (attached.has(id)) send(id, 'pty:data', id, data)
  },
  exit: (id, code) => {
    exited.set(id, code)
    if (attached.has(id)) send(id, 'pty:exit', id, code)
    // Nobody can pop out a finished terminal; an open pop-out already holds its output.
    if (!windows.has(id)) forget(id)
  }
})

function send(id: string, channel: string, ...args: unknown[]): void {
  const win = windows.get(id)
  if (win && !win.isDestroyed() && !win.webContents.isDestroyed()) win.webContents.send(channel, ...args)
}

function forget(id: string): void {
  history.delete(id)
  exited.delete(id)
}

const changed = () => sendToWindow('popout:changed', [...windows.keys()])

export const poppedOut = (): string[] => [...windows.keys()]

/** Opens (or brings forward) the window for one terminal. */
export function popOut(id: string, title: string, look: { mc: boolean; theme: string } = { mc: false, theme: 'dark' }): void {
  const open = windows.get(id)
  if (open && !open.isDestroyed()) {
    if (open.isMinimized()) open.restore()
    open.focus()
    return
  }
  // Pop-outs belong to the main window: when it really closes (quit), they close with it.
  const main = getMainWindow()
  if (main && !watched.has(main)) {
    watched.add(main)
    main.once('closed', closeAllPopouts)
  }
  const win = new BrowserWindow({
    width: 960,
    height: 640,
    minWidth: 420,
    minHeight: 260,
    title,
    icon: APP_ICON,
    backgroundColor: '#08090d',
    autoHideMenuBar: true,
    webPreferences: { preload: join(__dirname, '../preload/index.js'), sandbox: false, contextIsolation: true }
  })
  windows.set(id, win)
  const query: Record<string, string> = { popout: id, title, theme: look.theme, ...(look.mc ? { mc: '1' } : {}) }
  if (process.env.ELECTRON_RENDERER_URL) void win.loadURL(`${process.env.ELECTRON_RENDERER_URL}?${new URLSearchParams(query)}`)
  else void win.loadFile(join(__dirname, '../renderer/index.html'), { query })
  // The page's <title> would replace the agent's name.
  win.on('page-title-updated', (e) => e.preventDefault())
  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })
  win.on('closed', () => {
    if (windows.get(id) !== win) return
    windows.delete(id)
    attached.delete(id)
    if (exited.has(id)) forget(id)
    changed()
  })
  changed()
}

/** The pop-out's first call: what the terminal printed so far. Output after this is sent to it live. */
export function attachPopout(id: string): { history: string; exitCode?: number } {
  attached.add(id)
  return { history: history.get(id) ?? '', exitCode: exited.get(id) }
}

/** Back into the main window (closing the pop-out does the same). */
export function popIn(id: string): void {
  const win = windows.get(id)
  if (win && !win.isDestroyed()) win.close()
}

export function setPopoutTitle(id: string, title: string): void {
  const win = windows.get(id)
  if (win && !win.isDestroyed()) win.setTitle(title)
}

/** The agent was closed: its pop-out goes too, and its output is dropped. */
export function closePopoutFor(id: string): void {
  popIn(id)
  forget(id)
}

export function closeAllPopouts(): void {
  for (const win of windows.values()) if (!win.isDestroyed()) win.destroy()
  windows.clear()
  attached.clear()
}

/** Brings the pop-out forward, when there is one; true if it did. */
export function focusPopout(id: string): boolean {
  const win = windows.get(id)
  if (!win || win.isDestroyed()) return false
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
  return true
}
