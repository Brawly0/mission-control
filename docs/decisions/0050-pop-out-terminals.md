# 0050: Pop-out terminals

Date: 2026-12-12. Status: accepted.

## Context

Agent terminals lived only inside the main window (tabs, grid, dock). To watch
one chat on another screen, or to move it freely next to an editor, you had to
move the whole app.

## Decision

- **Only the view moves.** A pop-out is a second `BrowserWindow` loading the
  same renderer with `?popout=<terminal id>`; `main.tsx` then renders
  `PopoutTerminal` (a slim bar and a `TerminalPane`) instead of the app. The
  process stays in the terminal host, so nothing restarts or loses state.
- **Scrollback without a gap.** `main/popouts.ts` keeps each live terminal's
  recent output (capped at 300,000 characters, like `terminalBus`) through a
  `ptyTaps` listener. The pop-out's first call, `attachPopout`, returns that
  history. From then on the same listener forwards live output to that window.
  The main process handles both in order, so nothing is missed or repeated.
- **One window drives.** While a terminal is popped out, the main window's
  `terminalBus` reports that it doesn't own the input, and `TerminalPane` sends
  no resizes. Otherwise both windows' xterms would answer the terminal's queries
  and fight over its size. The Agents cell shows a placeholder ("Show window",
  "Bring back here") and still marks the agent exited when its process ends.
- **Coming back.** "Back to Mission Control" in the pop-out, "Bring back here" in
  the main window, or simply closing the pop-out puts the terminal back. Closing
  the agent closes its pop-out. When the main window really closes (quit), the
  pop-outs close with it. Renaming the agent renames its window, and clicking an
  agent's notification brings its pop-out forward.
- Pop-outs aren't restored after a restart; agents come back in the main window.

## Verification

`MC_SMOKE_POPOUT=1` pops a real PowerShell agent out and back, with no model
calls. It checks the scrollback, typing in each window (the command runs once),
the terminal's width following the pop-out, and the placeholder.
