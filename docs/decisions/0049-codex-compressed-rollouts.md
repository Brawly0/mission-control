# 0049: Read Codex's compressed rollouts

Date: 2026-12-10. Status: accepted. Builds on 0020.

## Context

Codex CLI (0.17x) now keeps a chat as `rollout-….jsonl` only while it runs and
compresses it to `rollout-….jsonl.zst` when it ends; older chats were migrated
too. Mission Control read only `.jsonl`, so the top bar's Codex meter showed
limits during a run and lost them once the file was compressed. Codex chats,
usage and stats disappeared the same way.

## Decision

- `codexData.ts` accepts both spellings. Plain files keep the head/tail read; a
  `.zst` is streamed once through Node's built-in zstd decoder (no dependency)
  and cached by size and mtime. A finished `.zst` doesn't change, so that pass
  happens once per app run.
- Lines stay bytes until a cheap substring check says they matter (meta, user
  prompts, turn context, token counts); only those are parsed. Measured on 171
  files (377 MB compressed, 765 MB raw): about 2.5 s cold, under 50 ms warm.
- At most three files decode at once, overlapping callers share one pass, and a
  chat found as both `.jsonl` and `.zst` counts once, from the newer file.
- A `.zst` cut off mid-write keeps whatever decoded before the cut.
- The top bar polls every 30 s and also refreshes on focus and when the window
  becomes visible.

## Search index

`indexWorker.ts` reads plain rollouts incrementally by byte offset. A `.zst`
can't be read from an offset, but it never changes once written, so the worker
decompresses it whole and rebuilds that chat's search rows from scratch. That
also clears rows left behind by its `.jsonl`. While both files exist, Codex is
still compressing, so the `.zst` is skipped until the `.jsonl` is gone. A `.zst`
that won't decode isn't recorded, so the next run tries it again. On 171 files
the first pass takes about 21 s in the background worker; later runs skip them.
