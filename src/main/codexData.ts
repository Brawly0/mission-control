import { createReadStream, existsSync, promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { createZstdDecompress } from 'node:zlib'
import type { ChatMessage, CodexUsage, RateLimitInfo, SessionDetail, SessionRecap, SessionSummary } from '../shared/types'
import { codexLimits, codexPrompt, codexRecapBuilder, codexReply, codexTotals, type CodexTokens } from '../shared/codex'
import { prettyWorktreeName, titleFromPrompt, worktreeParent } from '../shared/projectLook'
import { whichSync } from './pty'

/**
 * Codex CLI chats, read from ~/.codex (or $CODEX_HOME) the way claudeData.ts reads ~/.claude:
 * read-only, never written (ADR 0020). Session files can grow large, so listings read only the
 * head (session meta, first prompt) and the tail (latest prompt, token totals, plan limits).
 */

export const codexHome = process.env.CODEX_HOME || join(homedir(), '.codex')
const sessionsRoot = join(codexHome, 'sessions')

const HEAD_BYTES = 256 * 1024
const TAIL_BYTES = 128 * 1024
const MAX_MESSAGES = 600

/**
 * Codex keeps a chat as rollout-…jsonl while it runs and compresses it to rollout-…jsonl.zst when it ends
 * (older chats are migrated too), so both spellings name a chat. A .zst can't be read from the tail:
 * it's streamed once, parsing only the lines a listing needs, and cached until it changes.
 */
const ROLLOUT_ID = /rollout-.*?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl(?:\.zst)?$/i
function codexIdFromFile(name: string): string | null {
  const m = ROLLOUT_ID.exec(name)
  return m ? m[1].toLowerCase() : null
}
const compressed = (file: string) => file.toLowerCase().endsWith('.zst')
/** Lines a listing reads (meta, prompts, models, token counts); the rest is tool output and replies. */
const USAGE_LINE = (l: Buffer) => l.includes('"token_count"') || l.includes('"turn_context"')
const LISTING_LINE = (l: Buffer) => USAGE_LINE(l) || l.includes('"session_meta"') || l.includes('"role":"user"') || l.includes('"role": "user"')

/** Runs at most `n` jobs at once: each zstd decoder holds its own window, so 170 at once is too many. */
function gate(n: number) {
  let active = 0
  const queue: (() => void)[] = []
  return async <T>(job: () => Promise<T>): Promise<T> => {
    if (active >= n) await new Promise<void>((r) => queue.push(r))
    active++
    try {
      return await job()
    } finally {
      active--
      queue.shift()?.()
    }
  }
}
const scanGate = gate(3)

const norm = (p: string) => p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()

/** What a listing knows about one Codex chat. */
interface CodexChat {
  file: string
  summary: SessionSummary
  totals: CodexTokens | null
  limits: RateLimitInfo | null
  model: string
}

const chatCache = new Map<string, { size: number; mtime: number; chat: CodexChat }>()
const fileById = new Map<string, string>()

let codexPath: string | null | undefined
export function codexInstalled(): boolean {
  if (codexPath === undefined) codexPath = whichSync('codex')
  return !!codexPath
}

/**
 * Every entry of a rollout, plain or zstd. A compressed file still being written ends mid-frame:
 * what decoded before that is kept. `want` skips JSON.parse for lines that don't matter.
 */
async function* entries(file: string, want?: (line: Buffer) => boolean): AsyncGenerator<any> {
  const raw = createReadStream(file, { highWaterMark: 1 << 20 })
  const input = compressed(file) ? raw.pipe(createZstdDecompress({ chunkSize: 1 << 20 })) : raw
  if (input !== raw) raw.on('error', (e) => input.destroy(e))
  // Lines stay bytes until wanted: one tool output can be megabytes over many chunks.
  let pending: Buffer[] = []
  const parse = (line: Buffer) => {
    if (line.length && line[line.length - 1] === 13) line = line.subarray(0, -1)
    if (!line.length || (want && !want(line))) return undefined
    try {
      return JSON.parse(line.toString('utf8'))
    } catch {
      return undefined /* partial or malformed line */
    }
  }
  try {
    for await (const chunk of input as AsyncIterable<Buffer>) {
      let start = 0
      for (let nl = chunk.indexOf(10); nl !== -1; nl = chunk.indexOf(10, start)) {
        const piece = chunk.subarray(start, nl)
        const line = pending.length ? Buffer.concat([...pending, piece]) : piece
        pending = []
        start = nl + 1
        const e = parse(line)
        if (e !== undefined) yield e
      }
      if (start < chunk.length) pending.push(chunk.subarray(start))
    }
  } catch {
    pending = [] /* truncated or unreadable: keep what was read */
  } finally {
    raw.destroy()
    if (input !== raw) input.destroy()
  }
  const e = pending.length ? parse(Buffer.concat(pending)) : undefined
  if (e !== undefined) yield e
}

async function collect(file: string, want: (line: Buffer) => boolean): Promise<any[]> {
  const out: any[] = []
  for await (const e of entries(file, want)) out.push(e)
  return out
}

async function readRange(file: string, start: number, length: number): Promise<string> {
  const handle = await fs.open(file, 'r')
  try {
    const buf = Buffer.alloc(length)
    const { bytesRead } = await handle.read(buf, 0, length, start)
    return buf.subarray(0, bytesRead).toString('utf8')
  } finally {
    await handle.close()
  }
}

function parseLines(chunk: string, dropFirst: boolean, dropLast: boolean): any[] {
  const lines = chunk.split('\n')
  if (dropFirst) lines.shift()
  if (dropLast) lines.pop()
  const out: any[] = []
  for (const line of lines) {
    if (!line.trim()) continue
    try {
      out.push(JSON.parse(line))
    } catch {
      /* partial or malformed line */
    }
  }
  return out
}

/** Every rollout file, newest folder first: sessions/YYYY/MM/DD/rollout-…jsonl(.zst). */
async function rolloutFiles(): Promise<string[]> {
  const out: string[] = []
  const sub = async (dir: string) => (await fs.readdir(dir).catch(() => [] as string[])).filter((n) => /^\d+$/.test(n)).sort().reverse()
  for (const y of await sub(sessionsRoot))
    for (const m of await sub(join(sessionsRoot, y)))
      for (const d of await sub(join(sessionsRoot, y, m))) {
        const dir = join(sessionsRoot, y, m, d)
        for (const n of await fs.readdir(dir).catch(() => [] as string[])) if (codexIdFromFile(n)) out.push(join(dir, n))
      }
  return out
}

/** Codex's own chat names (session_index.jsonl: one line per rename, newest last). */
let titleCache: { mtime: number; titles: Map<string, string> } | null = null
async function codexTitles(): Promise<Map<string, string>> {
  const file = join(codexHome, 'session_index.jsonl')
  try {
    const st = await fs.stat(file)
    if (titleCache?.mtime === st.mtimeMs) return titleCache.titles
    const titles = new Map<string, string>()
    for (const e of parseLines(await fs.readFile(file, 'utf8'), false, false)) if (e?.id && e.thread_name) titles.set(String(e.id).toLowerCase(), String(e.thread_name))
    titleCache = { mtime: st.mtimeMs, titles }
    return titles
  } catch {
    return new Map()
  }
}

async function readChat(file: string, titles: Map<string, string>): Promise<CodexChat | null> {
  const st = await fs.stat(file)
  const id = codexIdFromFile(basename(file))!
  const hit = chatCache.get(file)
  const title = titles.get(id)
  if (hit && hit.size === st.size && hit.mtime === st.mtimeMs) {
    // The name can arrive after the file last changed.
    if (title && hit.chat.summary.title !== title) hit.chat.summary = { ...hit.chat.summary, title, titleSource: 'claude-code' }
    return hit.chat
  }
  let head: any[], tail: any[] = []
  let headLen = st.size
  if (compressed(file)) {
    // One streamed pass gives the whole picture; its token counts also fill the usage cache.
    head = await scanGate(() => collect(file, LISTING_LINE))
    usageCache.set(file, { size: st.size, mtime: st.mtimeMs, points: pointsFrom(head) })
  } else {
    headLen = Math.min(st.size, HEAD_BYTES)
    head = parseLines(await readRange(file, 0, headLen), false, headLen < st.size)
    const tailStart = Math.max(headLen, st.size - TAIL_BYTES)
    tail = tailStart < st.size ? parseLines(await readRange(file, tailStart, st.size - tailStart), true, false) : []
  }
  const meta = head.find((e) => e?.type === 'session_meta')?.payload
  if (!meta) return null
  const all = [...head, ...tail]
  const newestFirst = [...all].reverse()
  const firstPrompt = all.map(codexPrompt).find(Boolean) ?? ''
  const lastPrompt = newestFirst.map(codexPrompt).find(Boolean) ?? ''
  const cwd = typeof meta.cwd === 'string' ? meta.cwd : ''
  const wt = worktreeParent(cwd)
  const started = Date.parse(meta.timestamp ?? '') || st.birthtimeMs
  const summary: SessionSummary = {
    id,
    projectKey: 'codex',
    tool: 'codex',
    title: title || titleFromPrompt(firstPrompt) || '(empty Codex chat)',
    titleSource: title ? 'claude-code' : 'prompt',
    firstPrompt: firstPrompt.slice(0, 500),
    lastPrompt: lastPrompt && lastPrompt !== firstPrompt ? lastPrompt.slice(0, 300) : undefined,
    cwd,
    gitBranch: typeof meta.git?.branch === 'string' && meta.git.branch !== 'HEAD' ? meta.git.branch : '',
    worktree: wt ? prettyWorktreeName(wt.name) : undefined,
    startedAt: started,
    updatedAt: st.mtimeMs,
    sizeBytes: st.size
  }
  // Totals are running counts, so only the newest one is right. If the tail holds none but the file has
  // an unread middle, the head's would be an older, smaller count: read the whole file instead (rare).
  let totals = newestFirst.map(codexTotals).find(Boolean) ?? null
  if (st.size > headLen && !tail.some((e) => codexTotals(e))) {
    const whole = await collect(file, USAGE_LINE)
    totals = [...whole].reverse().map(codexTotals).find(Boolean) ?? totals
  }
  const chat: CodexChat = {
    file,
    summary,
    totals,
    limits: newestFirst.map(codexLimits).find(Boolean) ?? null,
    model: newestFirst.find((e) => e?.type === 'turn_context' && e.payload?.model)?.payload.model ?? ''
  }
  chatCache.set(file, { size: st.size, mtime: st.mtimeMs, chat })
  return chat
}

/**
 * Every Codex chat on this computer, newest first. Exec runs Mission Control didn't start count too.
 * A chat caught mid-compression exists as both .jsonl and .jsonl.zst: the newer file wins. Callers
 * that overlap (the top bar's poll, Usage, Stats) share one pass.
 */
let chatsInFlight: Promise<CodexChat[]> | null = null
function allChats(): Promise<CodexChat[]> {
  chatsInFlight ??= (async () => {
    const [files, titles] = await Promise.all([rolloutFiles(), codexTitles()])
    const results = await Promise.allSettled(files.map((f) => readChat(f, titles)))
    const byId = new Map<string, CodexChat>()
    for (const r of results) {
      if (r.status !== 'fulfilled' || !r.value) continue
      const seen = byId.get(r.value.summary.id)
      if (!seen || r.value.summary.updatedAt > seen.summary.updatedAt) byId.set(r.value.summary.id, r.value)
    }
    // Drop files that are gone (a .jsonl Codex compressed away) so their old readings can't linger.
    const present = new Set(files)
    for (const f of [...chatCache.keys()]) if (!present.has(f)) chatCache.delete(f)
    for (const f of [...usageCache.keys()]) if (!present.has(f)) usageCache.delete(f)
    for (const [id, c] of byId) fileById.set(id, c.file)
    return [...byId.values()].sort((a, b) => b.summary.updatedAt - a.summary.updatedAt)
  })().finally(() => {
    chatsInFlight = null
  })
  return chatsInFlight
}

/** Codex chats that ran in a project folder or one of its worktrees (<project>\.claude\worktrees\…). */
export async function codexSessionsFor(projectPath: string): Promise<SessionSummary[]> {
  const here = norm(projectPath)
  if (!here) return []
  return (await allChats())
    .filter((c) => {
      const cwd = norm(c.summary.cwd)
      return cwd === here || cwd.startsWith(here + '\\.claude\\worktrees\\')
    })
    .map((c) => c.summary)
}

export async function codexFileFor(id: string): Promise<string | null> {
  if (!/^[\w-]+$/.test(id)) return null
  const want = id.toLowerCase()
  const hit = fileById.get(want)
  if (hit && existsSync(hit)) return hit
  // Codex may have just compressed it (.jsonl → .jsonl.zst): take the newest file for this id.
  let best: { file: string; mtime: number } | null = null
  for (const f of await rolloutFiles()) {
    if (codexIdFromFile(basename(f)) !== want) continue
    const mtime = (await fs.stat(f).catch(() => null))?.mtimeMs ?? -1
    if (!best || mtime > best.mtime) best = { file: f, mtime }
  }
  if (best) fileById.set(want, best.file)
  return best?.file ?? null
}

/** One Codex chat's listing entry (head and tail only), or null when there's no such chat. */
export async function codexSummary(id: string): Promise<SessionSummary | null> {
  const file = await codexFileFor(id)
  return file ? ((await readChat(file, await codexTitles()))?.summary ?? null) : null
}


/** The chat as prompts and replies, for the chat viewer and handoffs. */
export async function getCodexSession(id: string): Promise<SessionDetail> {
  const file = await codexFileFor(id)
  if (!file) throw new Error('This Codex chat has no session file (yet).')
  const summary = (await readChat(file, await codexTitles()))?.summary
  if (!summary) throw new Error('This Codex session file could not be read.')
  const messages: ChatMessage[] = []
  for await (const e of entries(file)) {
    const prompt = codexPrompt(e)
    const reply = prompt ? '' : codexReply(e)
    if (!prompt && !reply) continue
    const role: ChatMessage['role'] = prompt ? 'user' : 'assistant'
    const last = messages[messages.length - 1]
    if (last && role === 'assistant' && last.role === 'assistant') last.text += '\n\n' + reply
    else messages.push({ role, text: prompt || reply, timestamp: Date.parse(e.timestamp ?? '') || 0 })
  }
  const truncated = messages.length > MAX_MESSAGES
  return { summary, messages: truncated ? messages.slice(-MAX_MESSAGES) : messages, truncated }
}

const recapCache = new Map<string, { size: number; mtime: number; recap: SessionRecap }>()

/** "What we worked on" for a Codex chat; one streamed pass, cached until the file changes. */
export async function codexRecap(id: string): Promise<SessionRecap | null> {
  const file = await codexFileFor(id)
  if (!file) return null
  const st = await fs.stat(file)
  const hit = recapCache.get(id)
  if (hit && hit.size === st.size && hit.mtime === st.mtimeMs) return hit.recap
  const b = codexRecapBuilder(id)
  for await (const e of entries(file)) b.add(e)
  const recap = b.done()
  recapCache.set(id, { size: st.size, mtime: st.mtimeMs, recap })
  return recap
}

/**
 * The Codex chat a terminal just started: the newest rollout in `cwd` created since `since` that
 * no other agent has claimed. Codex can't be given a session id up front, so the app looks for it.
 */
export async function findNewCodexSession(cwd: string, since: number, taken: Set<string>): Promise<string | null> {
  const want = norm(cwd)
  const day = (t: number) => {
    const d = new Date(t)
    return join(sessionsRoot, String(d.getFullYear()), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0'))
  }
  for (const dir of [...new Set([day(Date.now()), day(since)])]) {
    const names = (await fs.readdir(dir).catch(() => [] as string[])).filter((n) => codexIdFromFile(n)).sort().reverse()
    for (const n of names) {
      const id = codexIdFromFile(n)
      if (!id || taken.has(id)) continue
      const file = join(dir, n)
      const st = await fs.stat(file).catch(() => null)
      if (!st || st.birthtimeMs < since - 2000) continue
      const meta = (await sessionMeta(file, st.size))?.payload
      if (meta && norm(String(meta.cwd ?? '')) === want) {
        fileById.set(id, file)
        return id
      }
    }
  }
  return null
}

/** The session_meta entry, from the head of a plain file or the first lines of a compressed one. */
async function sessionMeta(file: string, size: number): Promise<any> {
  if (!compressed(file)) return parseLines(await readRange(file, 0, Math.min(size, HEAD_BYTES)), false, true).find((e) => e?.type === 'session_meta')
  for await (const e of entries(file, (l) => l.includes('"session_meta"'))) return e
  return null
}

const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

type UsagePoint = CodexTokens & { at: number; model: string }
const usageCache = new Map<string, { size: number; mtime: number; points: UsagePoint[] }>()

/** Read cumulative reports in order: repeated reports contribute zero, and model changes apply only to new tokens. */
async function usagePoints(file: string): Promise<UsagePoint[]> {
  const st = await fs.stat(file)
  const hit = usageCache.get(file)
  if (hit && hit.size === st.size && hit.mtime === st.mtimeMs) return hit.points
  const points = pointsFrom(await scanGate(() => collect(file, USAGE_LINE)))
  usageCache.set(file, { size: st.size, mtime: st.mtimeMs, points })
  return points
}

function pointsFrom(rows: any[]): UsagePoint[] {
  const points: UsagePoint[] = []
  let model = 'unknown'
  let previous: CodexTokens = { input: 0, cachedInput: 0, output: 0, reasoning: 0 }
  for (const e of rows) {
    if (e.type === 'turn_context' && typeof e.payload?.model === 'string') model = e.payload.model
    const total = codexTotals(e)
    if (!total) continue
    const point: UsagePoint = { at: Date.parse(e.timestamp ?? '') || 0, model, input: 0, cachedInput: 0, output: 0, reasoning: 0 }
    for (const key of ['input', 'cachedInput', 'output', 'reasoning'] as const) point[key] = total[key] - previous[key]
    previous = total
    // Keep signed corrections too, so the all-time sum always equals the final reported total.
    if (point.input || point.cachedInput || point.output || point.reasoning) points.push(point)
  }
  return points
}

/** Token deltas belong to their report's timestamp, not the rollout file's modification date. */
export async function codexUsage(since: number): Promise<CodexUsage> {
  const chats = await allChats()
  const limits = chats.map((c) => c.limits).filter((l): l is RateLimitInfo => !!l).sort((a, b) => b.at - a.at)[0] ?? null
  const totals = { input: 0, cachedInput: 0, output: 0, reasoning: 0, sessions: 0 }
  const byDay = new Map<string, CodexUsage['byDay'][number]>()
  const byProject = new Map<string, CodexUsage['byProject'][number]>()
  const byModel = new Map<string, CodexUsage['byModel'][number]>()
  const add = <T extends { input: number; cachedInput: number; output: number; sessions: number }>(map: Map<string, T>, key: string, make: () => T, t: CodexTokens, seen: Set<string>) => {
    const row = map.get(key) ?? make()
    row.input += t.input
    row.cachedInput += t.cachedInput
    row.output += t.output
    if (!seen.has(key)) row.sessions++
    seen.add(key)
    map.set(key, row)
  }
  for (const c of chats) {
    const points = (await usagePoints(c.file)).filter(p => p.at >= since)
    if (!points.length) continue
    totals.sessions++
    const days = new Set<string>(), projects = new Set<string>(), models = new Set<string>()
    const parent = worktreeParent(c.summary.cwd)?.parent ?? c.summary.cwd
    for (const t of points) {
      totals.input += t.input
      totals.cachedInput += t.cachedInput
      totals.output += t.output
      totals.reasoning += t.reasoning
      const zero = { input: 0, cachedInput: 0, output: 0, sessions: 0 }
      const day = t.at ? dayKey(t.at) : 'unknown'
      add(byDay, day, () => ({ day, ...zero }), t, days)
      add(byProject, norm(parent), () => ({ projectPath: parent, ...zero }), t, projects)
      add(byModel, t.model, () => ({ model: t.model, ...zero }), t, models)
    }
  }
  const top = <T extends { input: number; output: number }>(m: Map<string, T>) => [...m.values()].sort((a, b) => b.input + b.output - (a.input + a.output))
  return {
    limits,
    totals,
    byDay: [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)),
    byProject: top(byProject),
    byModel: top(byModel),
    installed: codexInstalled()
  }
}
