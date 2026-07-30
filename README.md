<h1 align="center">Cline for Ollama</h1>

<p align="center">
An autonomous coding agent in VS Code that runs entirely against a local <a href="https://ollama.com">Ollama</a> server.
No cloud account, no API keys, no telemetry to a vendor — your code and your models stay on your machine.
</p>

---

## What this is

This repository is a slimmed-down fork of Cline focused on a single use case: a powerful
VS Code coding agent backed by **local Ollama models**. It keeps the full Cline agent loop
(plan/act, tool use with approval, file read/edit, terminal execution, codebase search,
streaming, error recovery, MCP) and removes every other product surface and cloud provider.

- **One provider:** Ollama, via the native `/api/chat` endpoint (so `num_ctx` / context window works).
- **Dead-simple settings:** Base URL + Model Name (+ optional context window / request timeout).
- **No cloud:** no Cline account, no OpenRouter/Anthropic/OpenAI/Bedrock/Vertex/etc.

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| [Bun](https://bun.sh) | 1.3.13+ | Package manager and task runner. Do **not** use npm/yarn/pnpm. |
| [Node.js](https://nodejs.org) | >= 22 | Runtime. |
| [VS Code](https://code.visualstudio.com) | >= 1.101 | Extension host. |
| [Ollama](https://ollama.com) | latest | Local model server. |

Pull a capable coding model first, for example:

```bash
ollama pull qwen2.5-coder:32b
# make sure the server is running (Ollama runs on http://localhost:11434 by default)
ollama serve
```

## Install & build

```bash
# 1. Install workspace dependencies (Bun workspaces)
bun install

# 2. Build the SDK packages to dist/ (the extension resolves @cline/* from dist)
bun run build:sdk

# 3. Build the VS Code extension (webview + esbuild bundle)
cd apps/vscode
bun run protos          # generate gRPC/proto code (first checkout only)
bun run build:webview   # build the React webview
bun run compile         # bundle the extension
```

To produce an installable VSIX (from `apps/vscode`):

```bash
bun run package
```

> Note: run the extension scripts from inside `apps/vscode`. Bun's name filter
> (`bun -F claude-dev ...`) does not match reliably on all setups; running from
> the package directory always works.

## Run the extension

1. Open this repo in VS Code.
2. Press `F5` (or run the `claude-dev` extension in a dev host) to launch the Extension Development Host.
3. Click the Cline icon in the Activity Bar to open the chat sidebar.

## Configure Ollama

Open the extension settings and set:

1. **Ollama Base URL** — default `http://localhost:11434`.
2. **Model Name** — e.g. `qwen2.5-coder:32b`. The list is auto-populated from Ollama's `/api/tags`; you can also type a model id manually.
3. *(Optional)* **Model Context Window** — default `32768`.
4. *(Optional)* **Request Timeout (ms)** — default `30000`.

Then just chat: **Start Ollama → set URL → set model → chat.**

If models don't load, confirm Ollama is running and reachable at the configured Base URL.

## Repository layout

```text
apps/vscode/        # The VS Code extension (package: claude-dev) + webview-ui
sdk/packages/
  shared/           # Contracts, schemas, tools, storage, path helpers
  llms/             # Provider/model layer — Ollama is the default provider
  agents/           # Stateless agent loop, tool orchestration, streaming
  core/             # Stateful session lifecycle, storage, default tools
```

Architecture dependency direction (unchanged from upstream):

```text
@cline/shared → @cline/llms → @cline/agents → @cline/core → apps/vscode
```

## Scripts

| Command | What it does |
|---------|--------------|
| `bun install` | Install all workspace deps |
| `bun run build:sdk` | Build `@cline/*` packages to `dist/` |
| `bun run test:unit` | Run SDK unit tests (agents, llms, core) |
| `cd apps/vscode && bun run protos` | Generate gRPC/proto code |
| `cd apps/vscode && bun run build:webview` | Build the extension webview |
| `cd apps/vscode && bun run compile` | Bundle the extension |
| `cd apps/vscode && bun run package` | Full production extension build (VSIX) |
| `cd apps/vscode && bun run test:unit` | Extension unit tests |

## License

[Apache 2.0 © Cline Bot Inc.](./LICENSE) — this fork retains the upstream license.
