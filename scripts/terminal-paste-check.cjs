// Run with Electron: electron scripts/terminal-paste-check.cjs
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

app.setPath('userData', path.resolve('out/terminal-paste-check-profile'));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false });
  const timeout = setTimeout(() => app.exit(2), 20000);
  try {
    await win.loadURL('about:blank');
    await win.webContents.executeJavaScript(fs.readFileSync(require.resolve('@xterm/xterm'), 'utf8'));
    const source = fs.readFileSync(path.resolve('src/renderer/src/components/TerminalPane.tsx'), 'utf8');
    const handler = source.match(/term\.attachCustomKeyEventHandler\([\s\S]*?\n    \}\)/);
    assert.ok(handler, 'TerminalPane keyboard handler found');
    const setup = handler[0];
    const run = async (legacy, text, bracketed) => win.webContents.executeJavaScript(`(async () => {
      const term = new Terminal();
      const host = document.createElement('div');
      document.body.append(host);
      term.open(host);
      const writes = [];
      term.onData(data => writes.push(data));
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        readText: async () => ${JSON.stringify(text)}, writeText: async () => {}
      }});
      ${legacy ? setup.replace("if (e.key === 'v' && !e.shiftKey) {", "if (e.key === 'v' && !e.shiftKey) { navigator.clipboard.readText().then(text => text && term.paste(text));") : setup};
      if (${bracketed}) await new Promise(resolve => term.write('\\x1b[?2004h', resolve));
      term.focus();
      const key = new KeyboardEvent('keydown', { key: 'v', keyCode: 86, ctrlKey: true, bubbles: true, cancelable: true });
      term.textarea.dispatchEvent(key);
      if (key.defaultPrevented) throw Error('Native paste was blocked');
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', ${JSON.stringify(text)});
      term.textarea.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
      await Promise.resolve();
      term.dispose();
      host.remove();
      return writes;
    })()`);
    assert.deepEqual(await run(true, 'paste check', false), ['paste check', 'paste check']);
    console.log('PASS: previous handler reproduces duplicate paste');
    assert.deepEqual(await run(false, 'paste check', false), ['paste check']);
    assert.deepEqual(await run(false, 'one\r\ntwo', true), ['\x1b[200~one\rtwo\x1b[201~']);
    assert.deepEqual(await run(false, 'paste check', false), ['paste check']);
    console.log('PASS: single-line, bracketed multiline, and repeated pastes emit once');
    clearTimeout(timeout);
    app.exit(0);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
});
