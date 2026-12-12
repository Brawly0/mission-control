import type { ProjectIcon } from './projectLook'
import type { PromptChatReply, PromptChatRequest, PromptResource, PromptSnippet, PromptTarget } from './promptStudio'
export interface Project {
  /** Folder name under ~/.claude/projects (encoded path). Empty for manually added projects with no sessions yet. */
  key: string
  /** Real working directory, read from session files (falls back to a decoded guess). */
  path: string
  /** Every ~/.claude/projects folder whose chats belong here: the project's own plus its worktrees'. */
  keys: string[]
  /** What the app shows: your own name, else the README's title, else the folder name. */
  name: string
  /** The folder's own name, e.g. "WBP". */
  folderName: string
  /** First line of the README, or your own note. */
  description?: string
  /** Lucide icon name (see PROJECT_ICONS); picked automatically unless you chose one. */
  icon: ProjectIcon
  /** Avatar hue in degrees. */
  hue: number
  sessionCount: number
  lastActivity: number
  pinned: boolean
  /** True when this project only exists in the app's own store (added by hand). */
  manual: boolean
  /** True for Claude Code worktrees, desktop scratch workspaces and temp folders; hidden by default. */
  worktree: boolean
  meta: ProjectMeta
}

export type ProjectStatus = 'active' | 'paused' | 'done'

export interface ProjectReview {
  changes: GitChanges
  fingerprint: string
  projectPath: string
  checkCommand: string
  check?: ProjectCommandRun
  checkStale: boolean
  review?: Task
  reviewStale: boolean
}

export interface ProjectCommand {
  id: string
  name: string
  command: string
}

export interface ProjectCommandRun {
  id: string
  commandId: string
  projectPath: string
  name: string
  command: string
  state: 'running' | 'stopping' | 'passed' | 'failed' | 'stopped'
  startedAt: number
  finishedAt?: number
  exitCode?: number
  output: string
}

/** The user's own organization of a project, kept in the app's store. */
export interface ProjectMeta {
  commands?: ProjectCommand[]
  sortOrder?: number
  /** Agent selected for new interactive sessions. */
  preferredAgent?: AgentTool
  /** Your own name for the project; replaces the automatic one. */
  displayName?: string
  /** Your own icon and color; replace the automatic ones. */
  icon?: ProjectIcon
  hue?: number
  /** Sidebar section, e.g. "Work" or "Trading". */
  group?: string
  tags: string[]
  status?: ProjectStatus
  /** Free-form Markdown notes. */
  notes: string
  /** Command run after a headless task finishes, e.g. "npm test". Exit code 0 = passed. */
  checkCommand?: string
  /** Estimated monthly spend (USD, at API prices) after which automation for this project holds. */
  monthlyBudgetUsd?: number
  /** Model for new chats and tasks in this project ("opus", "sonnet", "haiku"); unset = Claude's default. */
  defaultModel?: string
  /** MCP servers loaded for agents Mission Control starts here; unset = all of them. */
  mcpAllow?: string[]
  /** Have Claude update the docs vault after each compaction (session briefing). */
  autoDocs?: boolean
}

export interface GitInitPreview {
  alreadyRepo: boolean
  /** Files that would go into the first commit (relative paths, first 200). */
  files: string[]
  fileCount: number
  totalBytes: number
  /** Files over 50 MB that would be committed. */
  large: { path: string; bytes: number }[]
  /** Files that look secret and are kept out by the ignore rules. */
  secretsExcluded: string[]
  gitignoreExists: boolean
  /** Lines that would be added to .gitignore. */
  gitignoreAdditions: string[]
}

export interface BudgetState {
  budget: number
  /** Estimated spend this calendar month, including the project's worktrees. */
  spent: number
  ratio: number
  over: boolean
}

/** Token totals; cost is an estimate at Anthropic API list prices. */
export interface UsageTotals {
  input: number
  output: number
  cacheWrite: number
  cacheRead: number
  cost: number
  sessions?: number
}

export interface UsageReport {
  /** Since this time (ms); 0 for all time. */
  since: number
  totals: UsageTotals
  byDay: (UsageTotals & { day: string })[]
  byProject: (UsageTotals & { projectKey: string; projectPath: string })[]
  byModel: (UsageTotals & { model: string })[]
  topSessions: (UsageTotals & { sessionId: string; projectKey: string; projectPath: string; title: string; updated: number })[]
}

/** Wall-clock time spent in chats (shared/vibeTime.ts): overlapping chats count once. */
export interface VibeTime {
  minutes: number
  /** Each tool on its own; the two can overlap, so they may add up to more than `minutes`. */
  claudeMinutes: number
  codexMinutes: number
  /** Extra chat time gained by running several chats at once (sum of every chat's time minus `minutes`). */
  parallelMinutes: number
  todayMinutes: number
  /** Since Monday. */
  weekMinutes: number
  /** Monday to Sunday of the week before. */
  lastWeekMinutes: number
  activeDays: number
  longestDay: { day: string; minutes: number } | null
  longestStreak: { days: number; from: string; to: string } | null
  /** Days in a row up to today (or yesterday) with at least one message. */
  currentStreak: number
  busiestHour: { hour: number; minutes: number } | null
  /** First message ever (ms), 0 when there are none. */
  firstAt: number
}

/** Exact Claude token counts from the chat index; dollars are estimates at API list prices. */
export interface ClaudeTokenStats {
  input: number
  output: number
  cacheWrite: number
  cacheRead: number
  total: number
  /** API replies (one per message id). */
  replies: number
  sessions: number
  costUsd: number
  /** What the cache reads would have cost at the full input price, minus what they cost. */
  cacheSavingsUsd: number
  byModel: { model: string; total: number; output: number; costUsd: number }[]
  topDay: { day: string; costUsd: number; total: number } | null
  topChat: { sessionId: string; title: string; projectPath: string; costUsd: number; total: number } | null
}

export interface VibeStats {
  claude: ClaudeTokenStats
  /** Codex's own running totals per chat (input includes cached input; output includes reasoning). */
  codex: CodexUsage['totals'] & { total: number; byModel: CodexUsage['byModel'] }
  time: VibeTime
  /** When the numbers were read. */
  at: number
}

export interface DashboardDay {
  day: string
  tool: AgentTool
  sessions: number
  events: number
  /** Estimated active chat minutes; gaps over 15 minutes are excluded. */
  activeMinutes: number
}

export interface DashboardActivity {
  days: DashboardDay[]
  sessions: number
  activeDays: number
  activeMinutes: number
}

export interface SearchHit {
  sessionId: string
  projectKey: string
  projectPath: string
  title: string
  role: 'user' | 'assistant'
  /** Text with matches wrapped in \u0001 … \u0002. */
  snippet: string
  timestamp: number
}

export interface IndexStatus {
  indexing: boolean
  done: number
  total: number
  sessions: number
  messages: number
  lastRun: number
  error?: string
}

/** Which coding agent a chat or terminal belongs to (ADR 0020). */
export type AgentTool = 'claude' | 'codex'
/** What a terminal runs: an agent CLI, a plain PowerShell, or the mc duo CLI (Claude and Codex together, ADR 0042). */
export type TerminalKind = AgentTool | 'shell' | 'mc'

export interface SessionSummary {
  id: string
  /** Codex chats say so; Claude chats leave it out. Codex chats have projectKey 'codex'. */
  tool?: AgentTool
  projectKey: string
  title: string
  firstPrompt: string
  cwd: string
  gitBranch: string
  /** Readable worktree name when the chat ran in a Claude Code worktree of the project, e.g. "semester schedule planning". */
  worktree?: string
  /** True when you renamed this chat in Mission Control. */
  renamed?: boolean
  /**
   * Where the title comes from: you (in Mission Control or /rename), Claude Code's automatic title,
   * a name Claude gave it in Mission Control (Name chats / Summarize), or the first prompt.
   */
  titleSource?: 'you' | 'claude-code' | 'claude' | 'prompt'
  /** The latest thing you asked in it. */
  lastPrompt?: string
  /** Set when the chat started in another folder (e.g. "C: drive") but is shown under this project. */
  movedFrom?: string
  /** True when you moved it here yourself, false when it was matched automatically. */
  movedByYou?: boolean
  startedAt: number
  updatedAt: number
  sizeBytes: number
}

/** A summary Claude wrote for a chat (Summarize with Claude), kept in Mission Control's store. */
export interface AiRecap {
  title: string
  bullets: string[]
  /** What's left to do, if anything. */
  next?: string
  at: number
}

/** "What we worked on" in one chat, read from its transcript for free (ADR 0017). */
export interface SessionRecap {
  sessionId: string
  startedAt: number
  endedAt: number
  /** Minutes with activity; breaks over 15 minutes don't count. */
  activeMinutes: number
  prompts: number
  /** The first few and the latest few things you asked. */
  firstPrompts: { text: string; at: number }[]
  lastPrompts: { text: string; at: number }[]
  /** Files Claude edited or created, most edited first (up to 12), relative to the chat's folder. */
  files: { path: string; edits: number; created: boolean }[]
  filesTotal: number
  /** Shell commands run, and commit messages. */
  commands: number
  commits: string[]
  /** Claude's last reply, usually the wrap-up of the latest work. */
  lastReply: string
  compactions: number
  /** Claude's own summary, when you asked for one. */
  ai?: AiRecap
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
  timestamp: number
}

export interface SessionDetail {
  summary: SessionSummary
  messages: ChatMessage[]
  truncated: boolean
}

/** A Markdown note in a project's docs vault (docs/ plus CLAUDE.md, README.md…). */
export interface VaultNote {
  path: string
  /** Path from the project folder, with forward slashes. */
  rel: string
  /** File name without .md. */
  name: string
  title: string
  /** Folder from the project folder ('' for the project root). */
  folder: string
  mtime: number
  size: number
  tags: string[]
  /** Notes this one links to (rel paths). */
  links: string[]
  /** Link targets that match no note. */
  unresolved: string[]
  /** Written by Claude for the vault (frontmatter "generated: claude"). */
  generated: boolean
}

export interface VaultInfo {
  projectPath: string
  notes: VaultNote[]
  /** docs/INDEX.md exists: the vault has been built. */
  hasIndex: boolean
  /** CLAUDE.md points Claude at docs/INDEX.md. */
  claudeMdLinked: boolean
  /** Newest change to a Claude-written note (ms), 0 if none. */
  updatedAt: number
}

export interface DocFile {
  /** Changes when the file changed on disk, so viewers re-read it. */
  version?: number
  name: string
  path: string
}

export interface TerminalSpec {
  cwd: string
  /** Arguments passed to the claude CLI, e.g. ['--resume', id]. */
  args: string[]
  /** 'claude' runs the Claude Code CLI, 'codex' the Codex CLI, 'mc' the bundled duo CLI, 'shell' a plain PowerShell. */
  kind: TerminalKind
  cols: number
  rows: number
}

export interface TerminalInfo {
  id: string
  pid: number
  /** Session id for claude terminals: assigned via --session-id for new sessions, or the one being resumed. */
  sessionId?: string
}

/** Where a handoff from one agent to the other was written, and what the new agent is told. */
export interface Handoff {
  file: string
  prompt: string
  /** The chat it was built from. */
  sessionId: string
  title: string
  /** Where that chat ran (a worktree's folder for worktree chats); the new agent starts there too. */
  cwd: string
}

/** Codex's own plan limits and token use, read from its session files in ~/.codex (ADR 0020). */
export interface CodexUsage {
  /** The newest limits Codex reported (windows named five_hour / seven_day, like Claude's); null before any Codex chat. */
  limits: RateLimitInfo | null
  totals: { input: number; cachedInput: number; output: number; reasoning: number; sessions: number }
  byDay: { day: string; input: number; cachedInput: number; output: number; sessions: number }[]
  byProject: { projectPath: string; input: number; cachedInput: number; output: number; sessions: number }[]
  byModel: { model: string; input: number; cachedInput: number; output: number; sessions: number }[]
  /** False when the Codex CLI isn't on PATH. */
  installed: boolean
}

/** A Claude Code hook call reported by one of the app's agents. */
export interface HookEvent {
  /** Stop hook's final reply, when supported by the CLI. */
  lastReply?: string
  agentId: string
  /** hook_event_name, e.g. 'UserPromptSubmit', 'Stop', 'Notification'. */
  event: string
  sessionId?: string
  message?: string
  notificationType?: string
  /** SessionStart source: 'startup' | 'resume' | 'clear' | 'compact'. */
  source?: string
  at: number
}

/** What is remembered about an open agent so it can be reopened after a restart. */
export interface SavedAgent {
  title: string
  cwd: string
  projectName: string
  kind: TerminalKind
  sessionId?: string
  worktree?: WorktreeInfo
  projectPath?: string
}

/** A saved set of agents with its layout, reopened in one click (ADR 0018). */
export interface Workspace {
  id: string
  name: string
  layout: 'tabs' | 'grid'
  /** Grid columns: 'auto' or '1'–'4'. */
  cols: string
  agents: SavedAgent[]
  createdAt: number
  updatedAt: number
}

export interface GitInfo {
  isRepo: boolean
  /** Top folder of this checkout (a worktree's own folder for worktrees). */
  root?: string
  branch?: string
  /** Number of changed + untracked files. */
  dirty?: number
  ahead?: number
  behind?: number
  isWorktree?: boolean
  /** Folder of the main checkout (same as root unless this is a worktree). */
  mainRoot?: string
}

/** A worktree + branch created by the app for one agent. */
export interface WorktreeInfo {
  path: string
  branch: string
  /** Branch it was created from and will be merged back into. */
  base: string
  repoRoot: string
}

export interface ChangedFile {
  path: string
  /** git name-status letter; '?' for untracked. */
  status: 'A' | 'M' | 'D' | 'R' | 'C' | 'T' | 'U' | '?'
  staged: boolean
}

export interface GitChanges {
  files: ChangedFile[]
  /** Unified diff of all changes, untracked files included as new files. */
  diff: string
  /** One-line summaries of commits on this branch since base (worktrees only). */
  commits: string[]
  base: string
}

/** UI state remembered between runs. */
export interface UiState {
  selectedPath?: string
  view?: 'home' | 'inbox' | 'project' | 'projects' | 'agents' | 'search' | 'usage' | 'tasks' | 'notebook' | 'knowledge' | 'skills' | 'prompts'
  layout?: 'tabs' | 'grid'
  showWorktrees?: boolean
  /** Sidebar shrunk to an icon rail. */
  sidebarCollapsed?: boolean
  /** Inbox items you dismissed (their keys change when something new happens). */
  inboxDismissed?: string[]
  /** Tasks page: the board, or the live terminals of running tasks. */
  tasksLayout?: 'board' | 'terminals'
}

export interface RecentSession extends SessionSummary {
  projectName: string
  projectPath: string
}

// ---------------------------------------------------------------- tasks

export type TaskColumn = 'todo' | 'running' | 'review' | 'done'
/** Headless runs `claude -p` in the background; interactive opens a normal agent terminal. */
export type TaskMode = 'headless' | 'interactive'
export type TaskPermission = 'auto' | 'acceptEdits' | 'plan' | 'bypassPermissions'

export interface TeamAssignment {
  id: string
  title: string
  prompt: string
  /** Relative files/directories owned by this worker; overlapping scopes run sequentially. */
  files: string[]
  dependsOn: string[]
}

export interface TeamPlan {
  summary: string
  size: 'small' | 'medium' | 'large'
  agents: TeamAssignment[]
}

export interface TaskTeam {
  /** Missing on older teams, which retain their background runner. */
  mode?: TaskMode
  phase: 'planning' | 'ready' | 'running' | 'paused' | 'review' | 'error'
  plannerId: string
  memberIds: string[]
  plan?: TeamPlan
  error?: string
  holdReason?: string
  /** Shared Claude spending cap, including planning and retries. Codex has no USD cap. */
  budgetUsd?: number
}

export interface TaskEvent {
  at: number
  kind: 'start' | 'tool' | 'text' | 'result' | 'error' | 'info'
  text: string
}

export interface TaskRun {
  cliState?: 'starting' | 'working' | 'needs-input' | 'idle' | 'closed'
  sessionId?: string
  startedAt: number
  finishedAt?: number
  /** One line describing what the agent is doing right now, e.g. "Editing src/app.ts". */
  activity?: string
  toolCalls: number
  turns?: number
  costUsd?: number
  /** Final answer of a headless run. */
  result?: string
  error?: string
  /** Recent events, newest last (capped). */
  events: TaskEvent[]
  /** Interactive runs: the agent (PTY) id while it's open. */
  agentId?: string
  /** Result of the project's check command after the run. */
  checks?: CheckResult
  /** Cost of earlier turns, before the current follow-up (internal). */
  costBefore?: number
  followUps?: number
  /** Commit made automatically from the run's worktree changes. */
  commit?: string
}

export interface CheckResult {
  command: string
  status: 'running' | 'passed' | 'failed' | 'error'
  exitCode?: number
  /** Last part of the combined output. */
  output: string
  startedAt: number
  finishedAt?: number
}

export interface Task {
  /** The original task owns its plan, shared worktree and aggregate progress. */
  team?: TaskTeam
  teamParentId?: string
  teamRole?: 'planner' | 'worker' | 'integrator'
  teamStepId?: string
  /** Reported cost of previous attempts; retained when an assignment is retried. */
  teamSpentUsd?: number
  tool?: AgentTool
  id: string
  title: string
  /** The prompt given to Claude. */
  prompt: string
  projectPath: string
  projectName: string
  column: TaskColumn
  mode: TaskMode
  permission: TaskPermission
  /** Run in its own git worktree + branch. */
  useWorktree: boolean
  /** Spending cap for headless runs (USD), passed as --max-budget-usd. */
  budgetUsd?: number
  model?: string
  createdAt: number
  updatedAt: number
  /** Position within its column (lower first). */
  order: number
  worktree?: WorktreeInfo
  run?: TaskRun
  /** Waiting in the auto-queue (headless To do tasks only). */
  queued?: boolean
  /** Tasks that must succeed before this one runs. */
  dependsOn?: string[]
  /** What happens when all dependencies have succeeded (default: start). */
  whenReady?: 'start' | 'queue' | 'none'
  /** The template this task was made from, if any. */
  templateId?: string
  /** When it's due (local time, ms). Without a time of day it's set to 9:00. */
  dueAt?: number
  /** Whether the user picked a time of day, or only a date. */
  dueHasTime?: boolean
  /** When the due reminder was shown, so it shows once. */
  remindedAt?: number
}

/** A compaction summary: what Claude Code wrote to carry on when a chat ran out of room. */
export interface Briefing {
  sessionId: string
  /** When the chat was compacted (ms). */
  at: number
  /** "auto" (the chat hit its limit) or "manual" (/compact). */
  trigger: string
  /** Chat size before compacting, in tokens. */
  preTokens: number
  title: string
  /** The project it belongs to (worktree chats and chats started from C:\ count as their project). */
  projectPath: string
  projectName: string
  /** The summary as Claude wrote it. */
  text: string
  /** The chat's .jsonl file. */
  transcript?: string
  /** Where Mission Control saved it, if it did. */
  savedPath?: string
}

/** A note of your own in the Notebook (project notes live in ProjectMeta.notes). */
export interface Note {
  id: string
  title: string
  /** Markdown. */
  body: string
  pinned?: boolean
  createdAt: number
  updatedAt: number
}

/** A doc file in some project, for the Knowledge page. */
export interface KnowledgeDoc extends DocFile {
  projectPath: string
  projectName: string
  /** The first "# heading", if any. */
  title: string
  size: number
  mtime: number
}

export interface KnowledgeHit {
  doc: KnowledgeDoc
  /** Up to three matching lines. */
  snippets: { line: number; text: string }[]
}

/** Claude Code on this computer: installed, version, logged in. */
export interface ClaudeStatus {
  /** Unknown diagnostic outcomes are exposed here; booleans remain conservative compatibility fields. */
  installation?: import('./readiness').ReadinessCheck
  authentication?: import('./readiness').ReadinessCheck
  /** Failed check means unknown, not disconnected. */
  error?: string
  installed: boolean
  version?: string
  loggedIn: boolean
  authMethod?: string
  /** "pro", "max", … */
  plan?: string
}

// ---------------------------------------------------------------- templates & schedules

/**
 * When a recurring template fires. Times are local, "HH:MM".
 * hourly: every `everyHours` hours; daily: every day; weekdays: Mon-Fri; weekly: on `weekday` (0 = Sunday).
 */
export interface Schedule {
  enabled: boolean
  kind: 'hourly' | 'daily' | 'weekdays' | 'weekly'
  time: string
  weekday?: number
  everyHours?: number
  /** What to do with the new task: start it, put it in the queue, or just add it to To do. */
  then: 'start' | 'queue' | 'todo'
  lastRunAt?: number
  nextRunAt?: number
}

export interface TaskTemplate {
  tool?: AgentTool
  id: string
  name: string
  /** Title and prompt may use {{project}}, {{date}}, {{time}} and {{weekday}}. */
  title: string
  prompt: string
  /** Fixed project; recurring templates need one. */
  projectPath?: string
  projectName?: string
  mode: TaskMode
  permission: TaskPermission
  useWorktree: boolean
  budgetUsd?: number
  model?: string
  schedule?: Schedule
  /** Pipeline: more steps that each run after the previous one succeeds (same project and settings). */
  steps?: { title: string; prompt: string; tool?: AgentTool; permission?: TaskPermission }[]
  createdAt: number
  updatedAt: number
}

export type TemplateInput = Omit<TaskTemplate, 'id' | 'createdAt' | 'updatedAt'>

export type UpdateState =
  | { state: 'idle' | 'checking' | 'none' | 'disabled'; version?: string; message?: string }
  | { state: 'available' | 'downloading'; version: string; percent?: number }
  | { state: 'ready'; version: string }
  | { state: 'error'; message: string }

export type NewTask = Pick<Task, 'tool' | 'title' | 'prompt' | 'projectPath' | 'projectName' | 'mode' | 'permission' | 'useWorktree' | 'budgetUsd' | 'model' | 'dueAt' | 'dueHasTime'> & {
  queued?: boolean
  templateId?: string
  dependsOn?: string[]
  whenReady?: Task['whenReady']
}

/** Plan rate-limit utilization reported by Claude Code (0-1 per window). */
/** Where a plan window is heading at the current pace. */
export interface PaceForecast {
  /** Share of the limit used per hour (0–1 scale). */
  ratePerHour: number
  /** Projected utilization when the window resets (can pass 1). */
  atReset: number
  /** When it runs out at this pace, if that's before the reset; 0 otherwise. */
  runsOutAt: number
  /** "recent": from the last hour of readings; "window": the average since the window started. */
  basis: 'recent' | 'window'
}

export interface RateLimitInfo {
  at: number
  status: string
  /** utilization is 0–1; resetsAt is epoch ms (0 when unknown). */
  windows: { name: string; utilization: number; resetsAt: number; forecast?: PaceForecast }[]
  /** "plan": polled from your Claude account; "task": reported by a headless task run. */
  source?: 'plan' | 'task'
  /** Subscription from Claude Code's login, e.g. "pro" or "max". */
  plan?: string
  /** Pay-as-you-go credits used once plan limits run out. */
  extraUsage?: { enabled: boolean; usedUsd: number; limitUsd: number }
  /** Why the latest refresh failed; the windows are then the last good ones. */
  error?: string
}

/** How much of one plan window a dollar of API-priced usage takes, measured from your readings (ADR 0016). */
export interface WindowRate {
  /** Share of the window (0–1) per dollar of usage at API prices. */
  perUsd: number
  /** The evidence: dollars of local usage and the share of the window it moved, from and to when. */
  usd: number
  share: number
  from: number
  to: number
  /** Share that moved while nothing ran on this computer (claude.ai, phone, other computers); left out. */
  outside: number
}

/** Chats started with Eco mode on against the rest, over the same period. */
export interface EcoCompare {
  since: number
  eco: { chats: number; replies: number; cost: number }
  other: { chats: number; replies: number; cost: number }
}

/** What things cost on your plan: a rate per window, prices per model, and the Eco check. */
export interface PlanRate {
  at: number
  /** By window name (five_hour, seven_day…); missing until there's enough evidence. */
  windows: Record<string, WindowRate>
  /** API-priced dollars per million tokens (all kinds, cache included), most used first. */
  models: { model: string; usdPerMTok: number; tokens: number }[]
  /** How many saved readings the rate could draw on, and since when they go back. */
  readings?: number
  firstReading?: number
  eco?: EcoCompare
}

/** A day in review, for the daily digest. */
export interface Digest {
  /** The day it covers, local 2026-10-24. */
  day: string
  label: 'yesterday' | 'today'
  from: number
  to: number
  chats: number
  replies: number
  costUsd: number
  /** Share of the weekly limit that day's usage took (estimate), when the rate is known. */
  weekShare?: number
  topProjects: { projectPath: string; costUsd: number; chats: number }[]
  topChats: { sessionId: string; title: string; projectPath: string; costUsd: number }[]
  tasksFinished: number
  tasksFailed: number
  briefings: number
  /** Right now: tasks waiting for review, due today, overdue. */
  review: number
  dueToday: { id: string; title: string; dueAt: number }[]
  overdue: number
  /** The weekly limit right now, with where it's heading. */
  week?: { utilization: number; resetsAt: number; pace: string }
  generatedAt: number
}

/** Eco mode: what Mission Control changes in the chats and tasks it starts, to use less of your plan. */
export interface EcoSettings {
  enabled: boolean
  /** Model for new chats and tasks that have no model of their own (project default, task default); '' = Claude's default. */
  model: string
  /** --effort for every launch: '' = Claude's default. */
  effort: '' | 'low' | 'medium' | 'high'
  /** --autocompact window in tokens (compacts sooner, so every reply re-reads less); 0 = Claude's default. */
  autocompactTokens: number
  /** Coach long chats: when a chat grows, Claude is told to suggest compacting or handing off at a good moment. */
  coach: boolean
  /** Load the eco:coach skill into chats Mission Control starts. */
  skill: boolean
}

/** One installed (or used) skill. */
export interface SkillInfo {
  /** What Claude Code calls it, e.g. "graphify" or "eco:coach" for a plugin's skill. */
  id: string
  name: string
  description: string
  source: 'personal' | 'plugin' | 'project' | 'mission-control' | 'other'
  /** Plugin it comes from, or project folder for project skills. */
  plugin?: string
  projectPath?: string
  /** SKILL.md, and its folder ('' for skills that were used but aren't on disk). */
  path: string
  dir: string
  /** Rough tokens every chat carries to list it (name + description); 0 if Claude can't call it by itself. */
  listingTokens: number
  /** Rough tokens of SKILL.md, read when the skill is used. */
  bodyTokens: number
  /** Files in the skill's folder. */
  files: number
  /** false when its frontmatter says disable-model-invocation: only you can start it. */
  modelInvocable: boolean
}

/** How often a skill was used, from your chats. */
export interface SkillUse {
  skill: string
  uses: number
  /** Started by Claude (the Skill tool) or by you (/name). */
  byClaude: number
  byYou: number
  chats: number
  lastUsed: number
}

export interface AppSettings {
  /** Accelerator for the global show/hide hotkey, e.g. "Ctrl+Alt+M"; empty to disable. */
  hotkey: string
  /** Keep running in the tray when the window closes while agents or tasks are running. */
  closeToTray: boolean
  /** Auto-queue: start queued headless tasks by themselves. */
  queueEnabled: boolean
  /** How many queued tasks may run at the same time. */
  queueParallel: number
  /** Hold the queue while any plan window is at or above this percentage (0 disables the check). */
  queuePauseAtPercent: number
  /** Check for app updates at startup and every few hours. */
  autoUpdate: boolean
  /** Spending cap (USD) for headless tasks that don't set their own; 0 = none. */
  defaultTaskBudgetUsd: number
  /** Model for tasks that don't pick one and whose project has no default; '' = Claude's default. */
  defaultTaskModel: string
  /** Notify when one chat's estimated cost today passes this (USD); 0 = off. */
  chatCostAlertUsd: number
  /** Notify when the session or weekly plan limit passes this percentage (and again when it's used up); 0 = off. */
  planAlertPercent: number
  /** Eco mode: launch settings that use less of your plan (ADR 0015). */
  eco: EcoSettings
  /** A live chat turns amber (and you get one reminder) at this many tokens of context. */
  contextWarnTokens: number
  /** Your own key combinations by shortcut id ('' turns one off); missing ids use the defaults. */
  keybindings: Record<string, string>
  theme: 'dark' | 'light' | 'system'
  /** Zoom factor for the whole window, 0.7 to 1.6. */
  uiZoom: number
  /** Your name for the Home greeting; empty = the first name of your Windows account. */
  userName: string
  /** Save each compaction summary as a session briefing in the project's docs/briefings/. */
  autoBriefings: boolean
  /** Daily digest notification at this local time ("HH:MM"); '' = off. */
  digestTime: string
}

/** How big a live chat's context is: every reply re-reads all of it. */
export interface ContextUsage {
  sessionId: string
  /** Tokens in the conversation as of Claude's latest reply. */
  tokens: number
  model: string
  /** The model's context window. */
  window: number
  /** Estimated cost of re-reading the context once (one more reply), at API cache-read prices. */
  perTurnUsd: number
}

export interface McpServerInfo {
  name: string
  /** Where it's configured: your user config, this project in your user config, or the project's .mcp.json. */
  scope: 'user' | 'local' | 'project'
  /** "stdio" (a local program) or "http"/"sse" (a URL). */
  kind: string
  /** The command or URL, for recognizing it. */
  detail: string
  /** Whether agents Mission Control starts in this project load it. */
  enabled: boolean
}

/** What a new chat in a project carries before you type anything. */
export interface StartupReport {
  /** Measured from this project's recent chats: context size of the first reply. */
  measured?: { medianTokens: number; samples: number; model: string; firstTurnUsd: number }
  /** Instruction and memory files Claude Code loads, with estimated tokens. */
  files: { label: string; path: string; tokens: number }[]
  servers: McpServerInfo[]
  /** True when only some servers are loaded here (Mission Control passes --strict-mcp-config). */
  restricted: boolean
}

export interface QueueStatus {
  enabled: boolean
  parallel: number
  queued: number
  running: number
  /** Why the queue isn't starting tasks right now, if it isn't. */
  heldBecause?: string
}

export interface MissionControlApi {
  projectReview(path: string, base?: string): Promise<ProjectReview>
  startReviewChecks(path: string, base?: string): Promise<void>
  startCodeReview(path: string, base?: string, tool?: AgentTool): Promise<void>
  mergeReviewedWorktree(worktree: WorktreeInfo, fingerprint: string): Promise<string>
  projectBriefing(path: string): Promise<{ file: string; markdown: string }>
  draftProjectBriefing(path: string): Promise<{ file: string; markdown: string }>
  saveProjectBriefing(path: string, markdown: string): Promise<void>
  projectRuns(projectPath: string): Promise<ProjectCommandRun[]>
  startProjectCommand(projectPath: string, commandId: string, cwd?: string): Promise<ProjectCommandRun>
  stopProjectCommand(runId: string): Promise<void>
  projectCommandReport(runId: string): Promise<{ cwd: string; prompt: string }>
  onProjectRunChanged(cb: (run: ProjectCommandRun) => void): () => void
  listProjects(): Promise<Project[]>
  /** The last project list saved by listProjects (empty on a first start), to show while the real one loads. */
  cachedProjects(): Promise<Project[]>
  /** Pass a project's `keys` to include chats from its worktrees. */
  listSessions(projectKey: string | string[], projectPath?: string): Promise<SessionSummary[]>
  /** Shows a chat under another project; an empty path goes back to automatic matching. */
  moveSession(sessionId: string, projectPath: string): Promise<void>
  /** Your own title for a chat (stored by Mission Control); empty clears it. */
  renameSession(sessionId: string, title: string): Promise<void>
  /** "What we worked on" in a chat, from its transcript (free). */
  sessionRecap(sessionId: string): Promise<SessionRecap>
  /** Asks Claude (Haiku, a fraction of a cent) for a summary and a clear title; kept for next time. */
  summarizeChat(sessionId: string): Promise<AiRecap>
  /** Prompt Studio: one generator turn (a question or the finished prompt), using the resource library. */
  promptChat(req: PromptChatRequest): Promise<PromptChatReply>
  listPromptResources(): Promise<PromptResource[]>
  savePromptResource(r: Partial<PromptResource> & { title: string; content: string }): Promise<PromptResource>
  deletePromptResource(id: string): Promise<void>
  importPromptUrl(url: string): Promise<PromptResource>
  importPromptFiles(): Promise<PromptResource[]>
  listPromptSnippets(): Promise<PromptSnippet[]>
  savePromptSnippet(s: { title: string; text: string; target: PromptTarget }): Promise<PromptSnippet>
  deletePromptSnippet(id: string): Promise<void>
  /** Has Claude (Haiku, one call) give clear names to chats that only have their first prompt as a title; returns how many were named. */
  nameChats(sessionIds: string[]): Promise<number>
  getSession(projectKey: string, sessionId: string): Promise<SessionDetail>
  /** Writes a handoff from a project's chat (the newest one by `from` when no id is given) for the other agent. */
  writeHandoff(projectPath: string, from: AgentTool, to: AgentTool, sessionId?: string): Promise<Handoff>
  /** Codex plan limits and token use since a time (ms; 0 for all time). */
  codexUsage(since: number): Promise<CodexUsage>
  /** Whether the project has AGENTS.md (Codex's rules file) and CLAUDE.md. */
  rulesFiles(projectPath: string): Promise<{ claude: boolean; agents: boolean }>
  /** Creates AGENTS.md pointing Codex at CLAUDE.md, so both agents follow the same rules. */
  linkRules(projectPath: string): Promise<void>
  addProject(): Promise<string | null>
  addProjectPath(path: string): Promise<void>
  /** Asks for a folder in a native dialog; null if cancelled. */
  pickFolder(title?: string): Promise<string | null>
  createProject(opts: { parent: string; name: string; claudeMd: boolean; git: boolean }): Promise<string>
  /** A fresh temp folder for a throwaway chat. */
  quickChatFolder(): Promise<string>
  /** Sets up the permanent My PC advisor workspace if needed; its folder and the drives a chat there may reach. */
  myPc(): Promise<{ path: string; dirs: string[] }>
  listNotes(): Promise<Note[]>
  saveNote(note: Partial<Note>): Promise<Note>
  deleteNote(id: string): Promise<void>
  knowledgeDocs(): Promise<KnowledgeDoc[]>
  searchKnowledge(query: string): Promise<KnowledgeHit[]>
  getGuidedSetup(): Promise<GuidedSetupState>
  updateGuidedSetup(patch: Partial<Pick<GuidedSetupState, 'providers' | 'status' | 'step'>>): Promise<GuidedSetupState>
  checkConnections(request: ConnectionReadinessRequest): Promise<ReadinessResult>
  checkProjectReadiness(request: ProjectReadinessRequest): Promise<ReadinessResult>
  cancelReadiness(requestId: string): Promise<boolean>
  claudeStatus(force?: boolean): Promise<ClaudeStatus>
  codexStatus(force?: boolean): Promise<ClaudeStatus>
  reorderProjects(paths: string[]): Promise<void>
  /** Your first name for the greeting ('' if unknown). */
  userName(): Promise<string>
  listBriefings(): Promise<Briefing[]>
  /** Saves a briefing as a file (for older ones); returns the path. */
  saveBriefing(sessionId: string, at: number): Promise<string>
  /** The newest briefing file for a project, or null. */
  latestBriefing(projectPath: string): Promise<string | null>
  hasSummaryInstructions(projectPath: string): Promise<boolean>
  /** Adds "Summary instructions" to the project's CLAUDE.md so compaction writes a proper handoff. */
  addSummaryInstructions(projectPath: string): Promise<void>
  /** Folder names of Desktop and Documents, for New project. */
  commonFolders(): Promise<{ desktop: string; documents: string; home: string }>
  removeProject(path: string): Promise<void>
  togglePin(path: string): Promise<void>
  listDocs(projectPath: string): Promise<DocFile[]>
  /** Every note in the project's docs vault, with links resolved. */
  vaultNotes(projectPath: string): Promise<VaultInfo>
  /** Has Claude build (or update) the vault as a headless task; returns the task. */
  buildVault(projectPath: string, projectName: string, mode: 'build' | 'update', model?: string): Promise<Task>
  /** Watches one project's vault (null stops); vault:changed fires when its notes change. */
  watchVault(projectPath: string | null): void
  onVaultChanged(cb: (projectPath: string) => void): () => void
  readDoc(filePath: string): Promise<string>
  writeDoc(filePath: string, content: string): Promise<void>
  openInExplorer(path: string): Promise<void>
  openInVSCode(path: string): Promise<void>
  openExternalTerminal(cwd: string, args: string[]): Promise<void>

  ptySpawn(spec: TerminalSpec): Promise<TerminalInfo>
  ptyWrite(id: string, data: string): void
  ptyResize(id: string, cols: number, rows: number): void
  ptyKill(id: string): void
  onPtyData(cb: (id: string, data: string) => void): () => void
  onPtyExit(cb: (id: string, code: number) => void): () => void
  /** Shows one terminal in its own window (ADR 0050), or brings that window forward. */
  popOut(id: string, title: string, look?: { mc?: boolean; theme?: string }): void
  /** Closes a terminal's pop-out window; the terminal shows in the main window again. */
  popIn(id: string): void
  setPopoutTitle(id: string, title: string): void
  /** Ids of the terminals that are in their own window now. */
  poppedOut(): Promise<string[]>
  onPopoutsChanged(cb: (ids: string[]) => void): () => void
  /** In a pop-out window: the terminal's output so far; live output follows on onPtyData. */
  attachPopout(id: string): Promise<{ history: string; exitCode?: number }>

  onHookEvent(cb: (event: HookEvent) => void): () => void
  saveAgents(agents: SavedAgent[]): void
  listWorkspaces(): Promise<Workspace[]>
  /** Saves a new workspace, or replaces the one with this id; returns the saved list. */
  saveWorkspace(ws: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Workspace[]>
  deleteWorkspace(id: string): Promise<Workspace[]>
  loadSavedAgents(): Promise<SavedAgent[]>
  sessionExists(sessionId: string): Promise<boolean>
  focusWindow(): void

  recentSessions(limit: number): Promise<RecentSession[]>
  gitInfoMany(paths: string[]): Promise<Record<string, GitInfo>>
  createWorktree(projectPath: string): Promise<WorktreeInfo>
  getChanges(path: string, base?: string): Promise<GitChanges>
  commitAll(path: string, message: string): Promise<void>
  mergeWorktree(wt: WorktreeInfo): Promise<string>
  /** Asks the user in a native dialog first; resolves false if they cancel. */
  removeWorktree(wt: WorktreeInfo): Promise<boolean>
  setProjectMeta(path: string, patch: Partial<ProjectMeta>): Promise<void>
  search(query: string, opts?: { projectKey?: string | string[]; projectPath?: string; role?: 'user' | 'assistant'; limit?: number }): Promise<SearchHit[]>
  usageReport(sinceMs: number): Promise<UsageReport>
  dashboardActivity(): Promise<DashboardActivity>
  /** Exact Claude and Codex token totals, time spent and the facts behind them (Home stats). */
  vibeStats(): Promise<VibeStats>
  /** Per-session estimated cost and tokens for one project (from the index). */
  sessionUsage(projectKey: string | string[]): Promise<Record<string, UsageTotals>>
  indexStatus(): Promise<IndexStatus>
  reindex(): void
  onIndexStatus(cb: (s: IndexStatus) => void): () => void
  listTasks(): Promise<Task[]>
  createTask(t: NewTask): Promise<Task>
  planTaskTeam(id: string, mode?: TaskMode): Promise<void>
  finishTaskAgent(id: string): Promise<void>
  startTaskTeam(id: string): Promise<void>
  stopTaskTeam(id: string): Promise<void>
  updateTask(id: string, patch: Partial<Pick<Task, 'title' | 'prompt' | 'column' | 'order' | 'permission' | 'useWorktree' | 'budgetUsd' | 'model' | 'mode' | 'queued' | 'dueAt' | 'dueHasTime'>>): Promise<void>
  /** Continues a finished headless task's chat with a new prompt, in the background. */
  followUpTask(id: string, prompt: string): Promise<void>
  /** Runs the project's check command again for a finished task. */
  rerunChecks(id: string): Promise<void>
  previewGitInit(folder: string): Promise<GitInitPreview>
  initGit(folder: string): Promise<{ commit: string; files: number }>
  /** Monthly budget state of every project that has a budget, keyed by lower-cased project path. */
  budgets(): Promise<Record<string, BudgetState>>
  onBudgetsChanged(cb: () => void): () => void
  queueStatus(): Promise<QueueStatus>
  onQueueStatus(cb: (s: QueueStatus) => void): () => void

  listTemplates(): Promise<TaskTemplate[]>
  saveTemplate(t: TemplateInput, id?: string): Promise<TaskTemplate>
  deleteTemplate(id: string): Promise<void>
  /** Makes a task from a template now (and starts or queues it per the template's schedule setting when asked). */
  runTemplate(id: string, then: 'start' | 'queue' | 'todo', projectPath?: string): Promise<Task>
  onTemplatesChanged(cb: (t: TaskTemplate[]) => void): () => void
  /** The main process asks the UI to open an interactive task's agent (e.g. a recurring one fired). */
  onLaunchTask(cb: (taskId: string) => void): () => void

  appVersion(): Promise<string>
  updateStatus(): Promise<UpdateState>
  checkForUpdates(): Promise<void>
  installUpdate(): void
  /** Restarts into a downloaded update now, or downloads one and restarts when it's ready. */
  updateNow(): void
  onUpdateStatus(cb: (s: UpdateState) => void): () => void
  deleteTask(id: string): Promise<void>
  /**
   * Starts a task. Headless tasks run in the main process. For interactive tasks the main process
   * prepares the folder (and worktree) and returns how to launch the agent, which the UI then opens.
   */
  startTask(id: string): Promise<{ interactive?: { cwd: string; args: string[]; worktree?: WorktreeInfo } }>
  stopTask(id: string): Promise<void>
  /** Records the interactive agent a task runs in (or its finish). */
  setTaskRun(id: string, patch: Partial<TaskRun>, column?: TaskColumn): Promise<void>
  onTasksChanged(cb: (tasks: Task[]) => void): () => void
  /** A background task's terminal text so far (rebuilt from saved events for runs before this app session). */
  getTaskOutput(id: string): Promise<string>
  /** New terminal text from a running background task. */
  onTaskOutput(cb: (id: string, chunk: string) => void): () => void
  onRateLimit(cb: (info: RateLimitInfo) => void): () => void
  getRateLimit(): Promise<RateLimitInfo | null>
  /** Every installed skill (personal, plugins, projects, Mission Control's own). */
  listSkills(): Promise<SkillInfo[]>
  /** Skill uses in your chats since a time (ms). */
  skillUsage(since: number): Promise<SkillUse[]>
  /** Copies the eco:coach skill into a project's .claude/skills, for chats started outside Mission Control. */
  addEcoSkillToProject(projectPath: string): Promise<string>
  /** What things cost on your plan (share of each window per API-priced dollar), from saved readings. */
  planRate(force?: boolean): Promise<PlanRate>
  /** Yesterday or today in review. */
  getDigest(which: 'yesterday' | 'today'): Promise<Digest>
  /** Asks your Claude account for the latest plan-limit numbers now. */
  refreshRateLimit(): Promise<RateLimitInfo | null>
  /** Live agent counts, shown in the tray tooltip and menu. */
  reportStatus(summary: { agents: number; attention: number }): void

  getSettings(): Promise<AppSettings>
  /** Sets the window's zoom factor right away (not saved; save uiZoom in settings for that). */
  setZoom(factor: number): void
  /** Applies settings; resolves with an error message if the hotkey can't be registered. */
  setSettings(patch: Partial<AppSettings>): Promise<string | null>
  /** Main process asks the UI to go somewhere (tray menu, hotkey). */
  onNavigate(cb: (target: { view: string; newTask?: boolean; taskId?: string; chat?: { projectPath: string; sessionId: string } }) => void): () => void
  /** Context size of live chats, by session id (chats without a reply yet are left out). */
  contextUsage(sessionIds: string[]): Promise<Record<string, ContextUsage>>
  startupReport(projectPath: string, keys: string[]): Promise<StartupReport>

  getUiState(): Promise<UiState>
  setUiState(patch: Partial<UiState>): void

  /** True while the self-test runs (MC_SMOKE); the UI then exposes a small test handle. */
  smoke: boolean
}
import type { ConnectionReadinessRequest, GuidedSetupState, ProjectReadinessRequest, ReadinessResult } from './readiness'
export type { ConnectionReadinessRequest, GuidedSetupState, ProjectReadinessRequest, ReadinessResult, ReadinessCheck, ReadinessOutcome, ReadinessReason, CommandSuggestion } from './readiness'
