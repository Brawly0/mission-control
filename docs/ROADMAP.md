# Roadmap

## Pop-out terminals and compressed Codex chats (0.42.0)

- [x] Pop an agent's terminal out into its own window and back (cell button or menu); the process keeps running, the main window shows a placeholder (ADR 0050)
- [x] Fix: Codex usage meter, chats, stats and search read Codex's compressed `.jsonl.zst` chats; the meter refreshes every 30 s and on focus (ADR 0049)

## Accurate usage periods and narrow agent headers (0.41.1)

- [x] Agent headers reserve space for close, expand and menu controls in narrow grids
- [x] Removed transcript files invalidate stale indexed usage; surviving session files are reread without changing plan history
- [x] Codex usage periods and model totals use timestamped token deltas, rather than assigning whole chats to their last-active day and model
- [x] Stats explain unique Claude messages, chats with usage and local-date streaks

## mc memory, project chats and a context bar

- [x] mc keeps its own history per repo (git common dir) and seeds new sessions with it; `/history`, `/history clear` (ADR 0047)
- [x] mc reads the project's Claude and Codex chats read-only (tail reads) and gives the planner a digest; `/chats`, `/chats <n>`
- [x] `/brief` writes a session briefing to `docs/briefings/`; the banner shows the latest one
- [x] Context bar per agent under the prompt box, live `ctx %` while agents run, `/context`, bars in `/status` and `/usage`
- [x] Fix: resizing or moving the mc pane no longer leaves stale box edges or duplicated live rows (debounced repaint in mc, debounced fit and no fit mid-drag in the app)

## mc slash menu, a short Done card, and arrangeable agent grids (0.40.0)

- [x] mc resize/finish redraws: bounded transient frames, wrapped prompt/menu painting, atomic teardown, screen and Windows PTY regressions (ADR 0048)

- [x] mc: typing `/` opens a command menu under the prompt; Tab and ↑↓ move through it, Enter runs or fills, Esc hides it; values (modes, models, views) get their own short help
- [x] mc: new `/clear`, `/usage` (spend for both agents), `/model` (shows both, with model names), `/new` (forget earlier requests), `/version`, `/report` (everything the agents said in the last run)
- [x] mc: the Done card is short: what each agent delivered in one line, the checks from both merged into one line, the review in one line, at most two notes for you; agents report a one-sentence summary and leave out messages meant for each other
- [x] Agents tab and task agent grids: layout presets (Auto, 1–8 columns, 4+4, 8+8, 4×4, 8×8), drag a panel to swap or move it (or Alt + arrows), resizable dividers that snap even, Reset grid

## mc fixes: no questions, no plan errors, clean resizing (0.39.1)

- [x] mc no longer asks "Start building?" or shows the merge menu after a run: type the request, it builds, and you're back at the prompt (`/merge <id>`, `/clean <id>` later); `/yes` removed, `-y` still accepted
- [x] Fix: "The plan could not be read: the Codex part is missing" when the planner filed solo work under the other agent's key; solo work now sits under `work`, and an unreadable plan falls back to an answer or a one-agent build instead of stopping
- [x] Fix: resizing the pane (side-by-side terminals) left copies of the live rows and broke the input box; rows fit narrow panes and redraws count re-wrapped lines
- [x] Text copied from mc's own box no longer brings the `│` edges into the request

## mc teamwork, live work tree and a faster idle app (0.39.0)

- [x] The planner picks how much teamwork a request needs: answer (questions, nobody else runs), solo (one agent builds, the other reviews) or split; `/mode auto|split|claude|codex`, `--mode` (ADR 0046)
- [x] Builders get the planner's findings (`context`) instead of exploring the repo again; reviewers who also built continue their own session with a short prompt; empty diffs aren't reviewed
- [x] Every agent ends with a fixed report (Changed / Checked / Notes, or Verdict); mc merges them into one Done card
- [x] Claude Code style transcript: every tool call, command results, edit sizes, Codex reasoning and to-dos, thinking token counts; Markdown answers
- [x] Live work tree while agents run (boxes per folder/terminal/search/web/connector, pulse, working and finished animations, activity line, mood aura); `/aura` and `/view tree|lines`, saved in `%APPDATA%\mc`
- [x] Closed input box with a hint line; multi-line paste is one request; the planner sees earlier requests in the session
- [x] Fix: the first keys after a run were lost on Windows (raw/cooked switching); mc now stays in raw mode and handles Ctrl+C itself
- [x] Idle and startup trim: no endless empty-state animation, delayed index scan, shared project listing and git cache, hidden-window polls skipped, Tasks code lazy, cached project list on start (ADR 0045)

## mc feels like an AI terminal (0.38.0)

- [x] 0.37's AI terminal for Claude and Codex panes (activity strip, approval bar, prompt box, palette, GPU renderer, links) is removed: the request was about the mc terminal (ADR 0044)
- [x] mc input box: framed prompt with repo, branch and settings in its edge; the request stays boxed in the scrollback; ↑ history
- [x] Live status rows while agents work (spinner, current tool, timer, tool and file counts); only file changes, what the agents say and errors scroll by
- [x] Slash commands with Tab completion: /help /list /merge /clean /review /full /yes /planner /model /status /clear /exit
- [x] Plan and Done cards, Claude and Codex side by side when wide; after a run, m merges, d shows files changed, c throws it away

## mc duo CLI and Tasks archived (0.36.0)

- [x] `mc` terminal command (cli/): one prompt split between Claude and Codex, built in parallel in a fresh worktree, cross-reviewed, committed to a branch; `mc list / merge / clean` (ADR 0042)
- [x] Tasks tab archived: board, templates, task shortcuts and Home task cards hidden behind `TASKS_UI`; the engine stays for vault builds
- [x] `mc` in the app like Claude and Codex: Duo with mc on Home, mc button on projects, New menu, palette, Ctrl+Alt+D; shipped in the installer, interactive when opened without a prompt; linked-rings logo

## My PC advisor (0.35.0)

- [x] My PC: a permanent ~/My PC workspace where Claude is a personal PC advisor (looks, explains, recommends, asks before changing anything). It knows the machine (PC-PROFILE.md, surveyed daily: hardware, drives, apps, startup, network, projects, connectors), knows you (ABOUT-ME.md, which it keeps up to date), reaches every drive and all MCP connectors, and logs to PC-LOG.md. Ask my PC box on Home, palette entry and Ctrl+Alt+P (ADR 0041)
- [x] The C: drive project is folded into My PC: its chats, notes and tags show there and it leaves the sidebar
- [x] Briefing button and Broadcast press Enter as a separate keystroke, so the prompt is sent instead of sitting in the input box

## README titles and glass avatars (0.34.0)

- [x] Project names read past centered HTML heroes in READMEs (`<p align="center">`, logos, badges): the `# heading` or `<h1>` inside wins, then the logo's alt text, then the first text line. Fixes projects named `p align="center">`
- [x] Project avatars as monochrome glass tiles in the dark theme, with a faint per-project tint and a glowing selected state (ADR 0040)

## Aura palette (0.32.0)

- [x] Dark theme moves to the Aura palette: near-black base, periwinkle #668BFF accent with blue-violet gradients, softer success/warning/danger hues (ADR 0039)
- [x] (0.33.0) Aura artwork and glow: regenerated icon, empty states, Home hero and background in the Aura palette, plus glowing accent edges on primary buttons, active nav, focused agents and meters (ADR 0040)

## Brand logos and artwork (0.31.0)

- [x] The words "Claude" and "Codex" show as their logos across the app UI; chats, notes, prompts and snippets keep the words (ADR 0037)
- [x] Generated artwork: new app icon, empty-state illustrations, Home hero banner and a subtle dark-theme background (ADR 0038)

## Vibe coding stats (0.30.0)

- [x] Home: exact Claude and Codex token totals, clock time spent vibe coding (overlapping chats count once) and fun facts about spending (ADR 0036)
- [x] Header and weekly time card use the same clock time; verified against a full read of the raw session files
- [x] Visible **Briefing** button back on each Claude/Codex agent header; Write briefing now works for Codex too

## Live CLI task teams (2026-10-29)

- [x] Default Split into agents to real, writable Claude/Codex CLI terminals for workers and integration; retain background mode for unattended runs and USD caps
- [x] View all CLI agents from task cards/team controls, with Tabs/Grid, direct conversation, and explicit Finish assignment to release dependencies
- [x] Keep task-owned PTY lifetimes, shared worktree protections, bounded handoffs, pause/retry behavior and final checks/commit under the coordinator
- [x] Verify both providers through local CLI fixtures: real PTYs and single input delivery, navigation continuity, completion, checks/commit and both themes at normal/compact widths

- [x] Restore always-visible Claude/Codex Session and Week usage bars in the top header (0.29.1)

## v0.29: Completed task integration

- [x] Release guided setup, project readiness, first-task guidance and Fix problems together with the UI-improvement task
- [x] Use one connection diagnostic source with a compact, sanitized last-known display; preserve Home and task-agent workspaces
- [x] Remove cancelled queued readiness waiters and cover repeated cancellation with a regression test

## Tasks, Search, Projects and Settings clarity (2026-10-28)

- [x] Put the bounded Tasks project filter beside the title; align toolbar controls and wrap them at narrower widths
- [x] Keep all four board columns and workflow hints visible on empty boards, with a distinct filtered-empty message and clear New task action
- [x] Offer clickable plain-word Search examples through the existing debounced search flow
- [x] Align project card rows and action areas; reveal session actions on hover and keyboard focus, retaining touch access and the preferred provider
- [x] Replace repeated project descriptions with activity context and group General settings into Profile, Notifications and Window
- [x] Size short Settings tabs to content, bound long tabs with scrolling, and extend the isolated no-model-call polish tour for these states

## Task agent workspace (2026-10-28)

- [x] Task-owned planner, worker and integrator tabs, with Tabs/Grid layouts and live provider output
- [x] Watch agents from task cards and team controls; waiting dependencies and completed output remain visible
- [x] Keyboard navigation, compact layout, both themes and isolated native fixture verification

## Guided setup and readiness verification (2026-10-28)

- [x] Add a dedicated `MC_SMOKE_ONBOARDING` dispatch with fail-closed local Claude/Codex version/auth/task fixtures, a restricted child PATH and provider/package-manager sentinels.
- [x] Verify provider selection, auth uncertainty/offline recovery, cancellation, non-Git/valid Git and invalid/unsupported manifests through production preload/IPC/readiness paths.
- [x] Verify explicit command review/edit/save without execution and preservation of existing project metadata; run real local task children, isolate edits in a Git worktree and display the real result/diff.
- [x] Exercise local task failure, interruption and retry; capture dark/light setup at the actual 960x600 minimum with overflow checks.
- [x] Verify missing-Git recovery and actual second-process setup/settings/project persistence; retain partial evidence on tour failures and scan captured application logs for diagnostic canaries.
- [x] Run existing free team, project-command/review and Codex fixture smoke coverage; typecheck, 273 tests and build passed (bundle-size warning remains).
- [x] Document reproducible free fixture commands, profile/repository isolation, supported manifests and ADR 0030.
- [x] Complete first-task guidance after the actual result is displayed and the current diff is explicitly acknowledged; preserve run identity and invalidate changed or unavailable review evidence.
- [x] Verify the connected flow through local provider fixtures, separate-process persistence, both themes and the minimum window size; retain reports and documented limits in development instructions.

## ✅ v0.1: Foundation
- [x] Project discovery from `~/.claude/projects` plus manual folders
- [x] Pinning, filter, hidden worktrees and scratch folders
- [x] Session list with titles, search, transcript viewer
- [x] Embedded terminals: new / continue / resume / shell
- [x] Tabs and grid layout, activity status lights
- [x] Docs panel with view and edit
- [x] Open in Windows Terminal / VS Code / Explorer

## ✅ v0.2: Real agent status
- [x] Claude Code **hooks** report to a local endpoint in the app, giving exact working / needs-you / done states
- [x] Windows notification when an agent finishes or needs permission; clicking it opens that agent
- [x] Rename agent tabs (double-click)
- [x] Restore open agents after restarting the app (exact session via `--session-id` + `--resume`)

## ✅ v0.3: Parallel agents without conflicts + new UI
- [x] Remember the last selected project, view, layout and window size
- [x] "New session in worktree": a git worktree and `mc/agent-xxxx` branch per agent
- [x] Review panel: an agent's diff next to its terminal; commit, merge into the base branch, or discard
- [x] Changes tab on every git project (uncommitted changes, commit all)
- [x] Git badges in the sidebar and project header (branch, changed files, ahead/behind)
- [x] Redesigned UI: Home dashboard, project avatars, icons, page tabs, status bar, toasts
- [x] Command palette (Ctrl+K, or Ctrl+Shift+P inside a terminal)

## ✅ v0.4: Organization
- [x] Groups (sidebar sections, collapsible) and tags (filter chips) for projects
- [x] Per-project status (active / paused / done) and Markdown notes that save as you type, in a new Overview tab
- [x] Full-text search across all chats (SQLite FTS5 in a worker thread, incremental; Ctrl+Shift+F)
- [x] Usage view: estimated cost and tokens per day, project, model and chat; cost per chat in chat lists

## ✅ v0.5: Tasks
- [x] Kanban board (To do / Running / Review / Done) with drag and drop; Start launches an agent on a card
- [x] Headless tasks: `claude -p --output-format stream-json` in the background, with live activity, tool calls, cost and result on the card
- [x] Per task: interactive or headless, permission mode, model, budget cap, own worktree
- [x] Task detail panel: prompt, result, activity timeline, worktree changes, Continue in terminal, Run again
- [x] Tray icon with status and menu; global show/hide hotkey (default Ctrl+Alt+M); close to tray while work runs
- [x] Plan rate-limit meters (5-hour and 7-day windows) in the status bar and Usage view

## ✅ v0.6: Automation
- [x] Task templates with `{{project}}`, `{{date}}`, `{{time}}`, `{{weekday}}` variables; Save as template from New task
- [x] Recurring templates: hourly, daily, weekdays, weekly; then start, queue, or add to To do
- [x] Auto-queue: queued headless tasks start by themselves, N at a time, held while plan usage is above a limit
- [x] Auto-update from the public releases repo (Brawly0/mission-control-releases); status bar shows "Update ready · Restart"

## ✅ v0.7: Chains and guardrails
- [x] Task dependencies: "Run after…", blocked/waiting/ready chips, Run anyway, chain view; loops prevented
- [x] Chains build on each other: a worktree task starts from the previous task's branch
- [x] Pipeline templates (steps), schedulable
- [x] Checks after a task: per-project command, ✓/✗ with output, Re-run checks; dependencies require passing checks
- [x] Headless worktree tasks commit their changes automatically (ready to merge)
- [x] Follow-up box: continue a finished task's chat in the background
- [x] Turn on git: preview, safe .gitignore, first commit (secrets and dependencies kept out)
- [x] Guardrails: default task budget, monthly project budgets with 80% warning, automation holds when over budget or plan usage is high
- [x] Unit tests (Vitest) and Windows CI (GitHub Actions)

## ✅ v0.8: Names and icons
- [x] Project names from the README title, with a one-line description; your own name, icon and color per project
- [x] Icons guessed from the folder name and README, shown everywhere a project appears
- [x] Chats from a project's Claude Code worktrees listed under the project, labeled with the worktree
- [x] Rename chats in the app; Claude Code's automatic chat names used when there's no /rename title
- [x] Chats started from a parent folder (C:\, Desktop) matched to the project they worked in; Move to project corrects it
- [x] Folders Claude Code was opened in are listed even without saved chats

## ✅ v0.9: Spend less
- [x] Context meter on live agents (from Claude's latest reply), amber/red levels, Compact button, one reminder per chat
- [x] Expensive-chat alert: notification when one chat passes a daily cost (default $20)
- [x] Default model per project (new chats and tasks) and for tasks in Settings
- [x] Startup cost per project: measured first-reply size, CLAUDE.md and memory files, MCP servers
- [x] Per-project MCP picker: agents and tasks load only the chosen servers (--strict-mcp-config)

## ✅ v0.10: Keyboard and polish
- [x] Shortcut registry (57 actions), cheat sheet (Ctrl+/), rebinding with conflict handling, keys in tooltips and the palette
- [x] Terminal-safe rules: plain Ctrl+letter stays with Claude and the shell
- [x] Collapsible sidebar (icon rail), light theme and "same as Windows", window zoom
- [x] Settings in tabs, Home quick actions, Usage folds temp and scratch folders

## ✅ v0.11: Dashboard
- [x] New look: top bar with search and New menu, regrouped sidebar, Claude Code status card
- [x] Home dashboard: greeting, clock, stats, action cards, recent activity, project cards with filters, running now, upcoming tasks, weekly usage, plan limits
- [x] Projects page (cards or list), Notebook (own and project notes), Knowledge (all docs, searchable and editable)
- [x] Task due dates with reminders; New project (folder, CLAUDE.md, git); Quick chat in a throwaway folder
- [x] Icon guessing goes by the README title, then the most-mentioned kind

## ✅ v0.12: Session briefings
- [x] Every compaction summary saved as docs/briefings/<date>-<chat>.md (automatic, free, any chat), with a notification
- [x] "Summary instructions" for CLAUDE.md so summaries are written as a handoff
- [x] New session from latest briefing; Knowledge → Session briefings (save older ones, start from any)
- [x] Briefing button / Ctrl+Shift+B asks a running agent for a briefing before the limit

## ✅ v0.13: Plan limits, always in view
- [x] Session (5-hour) and weekly limit meters in the top bar on every page: % used, color by level, time to reset
- [x] Polled from your Claude account every 3 minutes and when the window gets focus (the numbers `/usage` shows), not only during headless tasks
- [x] Usage page: % left, reset times, plan name, extra-usage status, Check now
- [x] Alert when a limit passes a set level (default 80%) and when it runs out (Settings → Spending)

## ✅ v0.14: Pace forecast and docs vault
- [x] Pace forecast for plan limits: projected usage at reset (faint bar), "out in …" in the top bar when a limit will run out first, a pace line on the Usage card, and an early alert
- [x] Docs vault per project: Claude builds docs/ as an Obsidian-style vault (INDEX hub, overview, architecture, setup, conventions, status, decisions) and links it from CLAUDE.md
- [x] Vault browser in the Docs tab: tree, [[wikilinks]], properties, outline, links and backlinks, graph view, live updates, new note
- [x] "Keep up to date": Claude refreshes the vault after each compaction (opt-in per project)

## ✅ v0.15: Skills and Eco mode
- [x] Skills page: every personal, plugin and project skill, what it does, how often you and Claude use it (from your chats), and what it costs in context; unused skills flagged
- [x] eco:coach skill, shipped as a plugin loaded into Mission Control's chats (--plugin-dir), or copied into a project
- [x] Eco mode (top bar, Ctrl+Alt+L): Sonnet by default, compact at 150k, optional lower effort, the eco:coach skill
- [x] Long-chat coach: the hook server tells Claude once at 60% and 85% of the compaction size (and when the session limit is nearly used up) to suggest compacting or a fresh chat

## ✅ v0.16: Plan cost and the inbox
- [x] Plan readings saved (90 days) and read back after a restart
- [x] Plan cost: share of the weekly (and session) limit per chat, task, project and vault build, calibrated from your readings against logged usage; 1% of the week in dollars and tokens per model
- [x] Eco check: cost per reply in Eco chats against the rest
- [x] "Needs you" inbox: agents, reviews, failures, due dates, limits, budgets, queue, updates; dismiss until something new happens; sidebar badge
- [x] Daily digest on the Inbox page and as a morning notification (time in Settings → General)

## ✅ v0.17: Agent layout, recaps and chat names
- [x] Minimize agents to a dock, maximize one to fill the window, resize grid columns and rows by dragging, choose the column count
- [x] Open a project's latest (or all) chats as agents in one click; resuming an open chat shows it
- [x] "What we worked on" recap in the chat viewer and as a "Last time" banner on resumed agents; optional summary by Claude
- [x] Clearer chat names: better first-prompt titles, Claude Code's ai-title, dates on duplicates, Name chats with Claude
- [x] One-click updates: an Update button in the top bar downloads and restarts; checks every 30 minutes and when the window gets focus

## ✅ v0.18: Reliable terminals, workspaces, send to several
- [x] Terminals run in a separate host process; closing a busy agent or quitting with many can't freeze the app (Windows ConPTY close deadlock)
- [x] Workspaces: save and reopen sets of agents with their layout
- [x] Send one prompt to several agents, with ready-made prompts
- [x] Self-tests run in their own profile (work while the installed app is open); quit stress test
- [x] Chat index survives a worker crash or a locked database (queries fail and retry instead of hanging); removing a worktree finishes even when Windows held the folder a moment

## ✅ v0.19: Make it solid
- [x] Real-use walkthrough: Markdown tables render everywhere, scratch folders hidden, palette groups, cleaner cards, search snippets and model names, DEVELOPMENT.md repaired
- [x] Code cleanup: App.tsx split into src/app/ hooks (1,349 → 852 lines); main/index.ts split into window, ipc, notify, terminals, docs (795 → 176 lines)
- [x] Speed and resource use (ADR 0019): renderer minified and rarely used code loaded on first use (startup JS 2.2 MB → 437 KB); idle CPU with 4 agents 2.5% → 0.8% (only working agents pulse); fewer git processes; speed self-test MC_SMOKE_PERF
- [x] UI simplification: less-used pages under **More** in the sidebar; one Settings button (your initials) and no theme button in the top bar (Settings → Appearance, Ctrl+Shift+L); no clock card on Home; the status bar only shows what's happening or needs you; "open" vs "working" agents labelled honestly everywhere (Home, tray, Projects); Settings reviewed and left as is
- [x] Known-issues backlog: everything fixable in the app is done. Left for you: delete old scratch chat folders in ~/.claude/projects if wanted, fix the GitHub MCP auth header, try Eco, Build vault and the morning digest in real use

## ✅ v0.20: Claude and Codex together (ADR 0020)
- [x] Codex agents in the app's terminals: New Codex session, status lights and notifications from Codex's own state signal, the trust screen shown as "needs you", restore and workspaces reopen the chat (`codex resume`)
- [x] Codex chats in each project's chat list with a badge; viewer, recap, rename and Summarize work for them
- [x] Handoffs both ways: "Continue in Codex / Claude" writes what the last chat did (asks, files, commits, git, rules, latest messages) to docs/briefings/ and starts the other agent reading it, in the same folder or worktree
- [x] Shared rules: one click adds an AGENTS.md that points Codex at CLAUDE.md
- [x] Codex usage: its 5-hour and weekly limits in the top bar next to Claude's, tokens by project and model on the Usage page
- [x] Self-test MC_SMOKE_CODEX (one short Codex turn and one short Claude turn)

## v0.21: UI clarity
- [x] Visible Claude / Codex selector beside New session, saved per project; new sessions, shortcuts, worktrees and briefing starts use the choice
- [x] Always label Claude and Codex chats and agents; simplify project and agent headers with secondary actions in menus (ADR 0021)

## v0.22: Projects, connections and a terminal button
- [x] Agent connections in the sidebar: Claude and Codex each show installed / signed in / version and plan, with setup commands, Usage, a terminal and refresh (ADR 0022)
- [x] Rename projects (display name only, the folder stays), drag to sort and right-click actions, in the sidebar and on the Projects page; the order is saved
- [x] Terminal button on the Agents bar: opens PowerShell in the active agent's folder (its worktree too), or the selected project
- [x] Self-test MC_SMOKE_WORKSPACE (no model calls)

## v0.23: Ask, run, review
- [x] Project Run panel: save commands, stream output, stop process trees, copy output and send a result to either agent (ADR 0023)
- [x] Shared project briefing: editable preview, recent chats from both agents, tasks, verification and git; new empty sessions and handoffs read the saved context
- [x] Codex in tasks: headless execution, resume, interactive tasks, queue and mixed-agent pipeline steps; provider labels and honest budget handling (ADR 0024)
- [x] Codex chats in incremental full-text search; Send to several agents for both tools
- [x] Review workflow: checks and read-only agent findings beside the diff, human review and checks tied to the current source snapshot before merge
- [x] Measure startup/idle CPU/memory; remove app-wide idle ticking and closed-menu layout reads, defer new tabs and hidden transcript reads

## v0.24: Workspace UI
- [x] Resizable bottom Terminal / Run dock with live shell scrollback preserved while collapsed or on other pages; actual folder and worktree context (ADR 0025)
- [x] Project navigation ordered Overview, Chats, Run, Changes, Briefing, Docs
- [x] Agent tabs grouped by project, provider labels, overflow switcher and static needs-you indicators
- [x] Review status cards for diff, checks and agent review; stale results called out and long outputs collapsed
- [x] Brand palette (Deep Space Navy, Midnight Slate, Electric Cyan, Signal Blue, Soft Violet) in dark/light themes; orbital terminal logo in the sidebar and Windows icon

## UI quality pass
- [x] Shared menus fit screen edges, escape clipped panes and support keyboard navigation with focus return
- [x] Readable helper/status text in both themes; consistent small controls, dialog spacing and compact page layouts
- [x] Consistent loading feedback for chats, activity, usage and documents; search shows progress and ignores outdated responses
- [x] Free visual tour covering both themes, minimum window width, menu keyboard behavior and settings at 125% zoom

## v0.25: Reliability and distribution
- [x] Preserve a valid settings backup and damaged input; merge older settings safely
- [x] Guard duplicate task starts and check reruns; count checks as running work; prevent queue restarts during shutdown
- [x] Respect automatic-update preferences and recover from failed/concurrent checks
- [x] First-run CLI setup guidance and setup terminal without selecting a project
- [x] Refresh public download documentation, screenshots and issue form
- [x] Native isolated install/upgrade/uninstall checks; gate publishing on packaged startup, process cleanup and update download verification

## v0.26: Agent teams
- [x] Split a task into one to six scoped assignments using its selected provider; preview the plan before launch
- [x] Run coordinated workers in one isolated worktree with ownership/dependency scheduling and live grouped progress
- [x] Pause/resume teams, preserve completed work and retry interrupted runs with total Claude cap accounting
- [x] Final integration, configured checks and one reviewable branch; no automatic merge or release
- [x] Mocked lifecycle tests and a free native UI/IPC/process smoke test in both themes

## Home dashboard redesign
- [x] Reference layout with five launch cards, five workspace metrics and six compact panels
- [x] Combined Claude/Codex activity heatmaps and estimated active-time charts from the local index
- [x] Provider-specific launch buttons, project actions, task/team filters and responsive dark/light styles

## Live task terminals
- [x] Tasks → Terminals: a live terminal for every running task, team agent and interactive run
- [x] CLI-style output for background runs (tool calls, output, replies, result) and the real PTY for interactive ones
- [x] Terminal tab in the task drawer; Start on the Tasks page brings the task's terminal up
- [x] One terminal shown in several panes with history replay and a single input owner

## Next ideas
- [ ] "Run this for me" for commands an agent can't run (works for both agents)
- [x] Prompt snippets you can insert into any agent (Prompt Studio, ADR 0035)
- [ ] Code signing so Windows SmartScreen stops warning
- [ ] Parallel branches in a chain (fan-out / fan-in) with automatic merge of several branches

## Later
- [x] Installer (`npm run dist`)
- [x] Usage: per-project budgets and alerts (v0.7)
- [x] Themes (light mode) (v0.10)
- [ ] MCP server and plugin overview per project
