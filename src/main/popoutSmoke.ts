import { BrowserWindow } from 'electron'
import { writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { ptyTaps } from './terminals'

/**
 * MC_SMOKE_POPOUT=1: pops a real PowerShell agent out into its own window (ADR 0050) and back. Checks the
 * pop-out starts with the scrollback, takes typing exactly once, sizes the terminal to its own window, and
 * that the main window shows a placeholder meanwhile and the live terminal again afterwards. No model calls.
 */
export async function popoutSmoke(win: BrowserWindow, outFile: string, log: (...values: unknown[]) => void) {
  const js = (w: BrowserWindow, code: string) => w.webContents.executeJavaScript(code)
  const pause = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms))
  const until = async (what: string, test: () => boolean | Promise<boolean>, tries = 150) => {
    for (let i = 0; i < tries; i++) {
      if (await test()) return
      await pause(100)
    }
    throw new Error(`Timed out waiting for ${what}`)
  }
  // No animation-frame wait: Windows pauses frames in a window covered by another, and two windows overlap here.
  const shot = async (w: BrowserWindow, name: string) => {
    w.show()
    await pause(500)
    const image = await Promise.race([w.webContents.capturePage(), pause(5000).then(() => null)])
    if (image) writeFileSync(outFile.replace(/\.png$/, `-${name}.png`), image.toPNG())
    else log(`[popout] no screenshot of ${name} (window not painting)`)
  }
  const screenText = (w: BrowserWindow) => js(w, `[...document.querySelectorAll('.xterm-rows')].map(e => e.innerText).join('\\n')`) as Promise<string>

  let output = ''
  let id = ''
  const tap = { data: (tid: string, d: string) => { if (tid === id) output += d } }
  ptyTaps.add(tap)
  const plain = () => output.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '')
  win.show()
  win.setContentSize(1440, 900)
  try {
    await until('the UI', async () => !!(await js(win, '!!window.__mcSmoke')))
    const cwd = JSON.stringify(tmpdir())
    const info = await js(win, `window.__mcSmoke.launch({ cwd: ${cwd}, projectPath: ${cwd}, projectName: 'Pop-out smoke', title: 'Pop-out smoke', kind: 'shell' })`)
    id = info.id
    await js(win, `window.__mcSmoke.setView('agents')`)
    await until('the prompt', () => plain().includes('PS '))
    // Typed into the main window's terminal (the pane that owns input).
    await js(win, `document.querySelector('.agent-cell.focused .xterm-helper-textarea').focus()`)
    for (const ch of 'echo before-pop\r') win.webContents.sendInputEvent({ type: 'char', keyCode: ch })
    await until('output before popping out', () => plain().includes('before-pop\r\n') || /before-pop\s*\r?\n.*before-pop/s.test(plain()))

    const before = BrowserWindow.getAllWindows().length
    await js(win, `document.querySelector('.agent-cell.focused .cell-controls button[title^="Open in its own window"]').click()`)
    await until('the pop-out window', () => BrowserWindow.getAllWindows().length === before + 1)
    const pop = BrowserWindow.getAllWindows().find((w) => w !== win && w.getTitle() === 'Pop-out smoke')
    if (!pop) throw new Error('No pop-out window titled after the agent')
    // The test process starts hidden; a hidden page doesn't paint its terminal.
    pop.show()
    pop.focus()
    await until('the pop-out page', async () => !pop.webContents.isLoading() && !!(await js(pop, `!!document.querySelector('.popout .xterm-rows')`)))
    try {
      await until('the scrollback in the pop-out', async () => (await screenText(pop)).includes('before-pop'), 50)
    } catch (e) {
      log('[popout] diag', JSON.stringify(await js(pop, `({ url: location.href, rows: document.querySelector('.popout .xterm-rows')?.innerText.slice(0, 300), hist: 0, visible: document.visibilityState, size: [innerWidth, innerHeight] })`)), JSON.stringify(await js(pop, `window.mc.attachPopout(${JSON.stringify(id)}).then(r => r.history.length)`)), pop.isVisible())
      throw e
    }
    await until('the placeholder in the main window', async () => !!(await js(win, `!!document.querySelector('.agent-cell.focused .popped-out')`)))
    log('[popout] window opened with the scrollback; main window shows the placeholder')

    // The terminal follows the pop-out's size, not the main window's.
    pop.setContentSize(720, 420)
    await pause(600)
    output = ''
    await js(pop, `document.querySelector('.popout .xterm-helper-textarea').focus()`)
    for (const ch of 'echo "cols=$($Host.UI.RawUI.WindowSize.Width)"\r') pop.webContents.sendInputEvent({ type: 'char', keyCode: ch })
    await until('typing in the pop-out', () => /cols=\d+/.test(plain()))
    const cols = Number(/cols=(\d+)/.exec(plain())![1])
    log(`[popout] terminal is ${cols} columns wide in a 720 px window`)
    if (cols > 100) throw new Error(`The terminal kept the main window's width (${cols} columns)`)
    // PowerShell repaints the input line on every key, so count what the command printed: typed twice, it runs twice.
    await pause(800)
    const ran = plain().match(/(^|\n)cols=\d+/g)?.length ?? 0
    if (ran !== 1) throw new Error(`The pop-out's command ran ${ran} times`)
    await shot(win, 'placeholder')
    await shot(pop, 'window')

    await js(pop, `document.querySelector('.popout-back').click()`)
    await until('the pop-out closing', () => pop.isDestroyed())
    await until('the terminal back in the main window', async () => !(await js(win, `!!document.querySelector('.agent-cell.focused .popped-out')`)) && (await screenText(win)).includes('cols='))
    output = ''
    await js(win, `document.querySelector('.agent-cell.focused .xterm-helper-textarea').focus()`)
    for (const ch of 'echo back-home\r') win.webContents.sendInputEvent({ type: 'char', keyCode: ch })
    await until('typing in the main window again', () => plain().includes('back-home'))
    await shot(win, 'back')
    log('[popout] back in the main window; typing works there again')

    await js(win, `window.__mcSmoke.closeAgent(${JSON.stringify(id)})`)
    log('[popout] ok')
  } finally {
    ptyTaps.delete(tap)
  }
}
