---
type: Architecture
title: Security and trust boundaries
description: Writes are confined by a virtual filesystem root, scans skip common secrets, and the coding agent has no shell or git access; browser tools add a filtered Playwright MCP surface.
tags: [architecture, security, trust-boundary, secrets, browser]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [agent, browser, workspace, coding, developer, pipeline]
---

# Trust Boundaries

| Boundary | Control | Limit |
|---|---|---|
| Model edits | `FilesystemBackend(root_dir=workspace, virtual_mode=True)` | Path containment, not OS sandboxing |
| Read-only phases | Write permission denied on `/**` | Read access is broad |
| Secret scanning | Skip `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, lock/min/map files | Pattern-based; cannot catch every secret |
| Binary handling | Skip known binary suffixes; null-byte check on first 1024 chars | Unknown binary formats may slip through |
| Shell execution | No shell tool | Agent cannot run tests or arbitrary commands |
| Browser | Filtered Playwright MCP tools; no arbitrary JS or file upload | Navigation is not origin-restricted yet |
| Git | No git operations | Agent edits the working tree only |
| Developer input | Terminal only; no HTTP/Slack delivery | Non-interactive runs fail the coding question |

# What the Model Sees

The enrichment prompt contains `render_context(tree)`:

- root path and file count,
- excerpts (up to 4000 chars each) of known manifests and docs (`pyproject.toml`, `package.json`, `README.md`, `AGENTS.md`, `CLAUDE.md`, `Dockerfile`, etc.),
- a file list with sizes, bounded by `summary_chars`.

It does not include skipped files or file content above `max_file_bytes`. Planning and coding prompts embed the enrichment brief and plan, not the full scan.

# Prompt-Injection Surface

Repository content is untrusted input. A malicious `README.md` or source comment can try to instruct the model. Mitigations are limited:

- read-only phases cannot write,
- coding writes only under the workspace root,
- no shell tool is exposed to the agent,
- browser tools are filtered and exclude arbitrary JS/file upload, but the agent can navigate to any URL,
- the system prompt tells the agent to follow the plan and ask when unsure.

There is no content sanitization or instruction hierarchy beyond the system prompt. Do not point the agent at a repository whose contents you do not trust.

# Artifact Exposure

`.openeng/*.json` may contain code excerpts, file paths, and agent summaries. Browser snapshots and screenshots may contain page content, tokens, or account data. These are plain files, not encrypted. `.openeng` is skipped by future scans, but it remains on disk and may be committed accidentally if `.gitignore` is absent in the target repo. `openeng/.gitignore` ignores `.env`, not `.openeng/` in target repos.

# Container Posture

- The Docker image runs as root.
- The workspace is bind-mounted read-write.
- Postgres, Redis, and Playwright MCP are published on host ports.
- Playwright runs headless Chromium with `--no-sandbox`.
- The container has outbound network access to OpenRouter and the browser sidecar.

For shared hosts, bind ports to loopback, run as a non-root user, and mount only the intended repository.

# Non-Goals

- No process isolation, seccomp, or container-per-run sandbox.
- No secret redaction beyond filename patterns.
- No browser URL allowlist; navigation is guided by the prompt, not enforced.
- No authentication or authorization; this is a local CLI.
- No audit log beyond `runs`, `questions.json`, and browser artifacts.

# Related

- [Workspace feature](/features/workspace/feature.md)
- [Coding feature](/features/coding/feature.md)
- [Deployment](/architecture/deployment.md)
