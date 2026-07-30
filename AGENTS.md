This is the **Cline for Ollama** monorepo — a slimmed-down Cline that ships a single product: a VS Code coding agent backed by a local **Ollama** server. Toolchain is **Bun 1.3.13** (package manager + task runner) with **Node >=22** as the runtime. Do not use npm/yarn/pnpm.

There is **no CLI, hub, desktop app, examples, evals, or cloud provider** in this tree — those product surfaces were removed. See [MIGRATION.md](./MIGRATION.md).

## Layout

```text
apps/vscode/            # VS Code extension (package: claude-dev) + webview-ui + testing-platform
sdk/packages/shared     # Contracts, schemas, tools, storage, path helpers
sdk/packages/llms       # Provider/model layer; Ollama is the default provider
sdk/packages/agents     # Stateless agent loop, tool orchestration, streaming
sdk/packages/core       # Stateful session lifecycle, storage, default tools
```

Dependency direction (keep this boundary): `@cline/shared → @cline/llms → @cline/agents → @cline/core → apps/vscode`.

## Provider policy

- **Ollama is the only intended provider.** The default `apiProvider` is `ollama` (see `apps/vscode/src/shared/api.ts`).
- Ollama uses the **native `/api/chat`** vendor (`sdk/packages/llms/src/providers/vendors/ollama.ts`) via `ai-sdk-ollama`, **not** the OpenAI-compatible `/v1` path — `/v1` ignores `options.num_ctx`, which would force the 4096-token server default.
- Ollama config: base URL (default `http://localhost:11434`), model id (free-form + `/api/tags` list), optional context window (default `32768`) and request timeout (default `30000` ms).

## Build / test

- SDK packages resolve each other through compiled `dist/` (their `exports` point only at `dist/`). Run `bun run build:sdk` after changing SDK source before building the extension or running SDK tests. Running processes do **not** hot-reload SDK source — rebuild and restart.
- `bun install` → `bun run build:sdk` → extension build. All commands run from the repo root with Bun.

## VS Code extension (`apps/vscode`, package `claude-dev`)

Run extension scripts from inside `apps/vscode` (bun's name filter `-F claude-dev` does not match reliably on all setups; the path-glob filter used for `build:sdk` does).

- **Codegen prerequisite (first checkout):** `bun run protos` (from `apps/vscode`) generates `src/generated/*`, `src/shared/proto/*`, and the webview gRPC client. Without it, `tsc`/esbuild fail with hundreds of "Cannot find module `@generated/...` / `@shared/proto/...`" errors. `build:webview` and `check-types` already run it.
- **Build:** `bun run build:webview` (webview UI) then `bun run compile` (extension bundle). `bun run package` does the full production VSIX build.
- **Test:** `bun run test:unit` (bun-based, no VS Code host needed). Integration/e2e suites download a VS Code build and need a GUI host.
- Ripgrep binaries live in `apps/vscode/bin/` (recreate via `bun run download-ripgrep`).
