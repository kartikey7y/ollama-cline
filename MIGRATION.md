# Migration: Cline → Cline for Ollama

This fork strips the multi-product Cline monorepo down to a single deliverable: a VS Code
coding agent backed by a local Ollama server. This document records what was removed and
what remains.

## Removed (entire product surfaces)

| Path | What it was |
|------|-------------|
| `apps/cli` | The `@cline/cli` terminal product (TUI + headless). |
| `apps/cline-hub` | The `@cline/cline-hub` daemon + dashboard webview. |
| `apps/vscode-rollout` | A/B rollout loader for the SDK-based extension. |
| `apps/examples/**` | Desktop (Tauri) app, menubar app, and all SDK example apps. |
| `sdk/examples/**` | SDK usage examples and example plugins. |
| `sdk/packages/sdk` | `@cline/sdk` umbrella package (unused by the extension). |
| `sdk/packages/ui` | `@cline/ui` React component library (desktop-only). |
| `evals/**` | Benchmark/eval harness. |
| `docs/**` | Multi-product Mintlify docs site (replaced by the root `README.md`). |
| `patches/@opentui-ui*` | TUI dependency patch (only used by the deleted CLI). |

## Root workspace changes (`package.json`)

- `workspaces` reduced to `sdk/packages/*`, `apps/*`, `apps/vscode/webview-ui`, `apps/vscode/testing-platform`.
- Removed scripts targeting deleted products: `cli`, `code`, `dev`, `build`, `build:apps`, `test:e2e:interactive`, `verify:*`, `version`, `release`, and CLI/hub entries in `test`/`test:unit`/`check`.
- `format`/`lint`/`fix`/`check` now target `sdk/` and `apps/vscode/` only.
- Removed `@opentui/*` overrides and the `@opentui-ui/dialog` `patchedDependencies` entry.

## Provider slim-down

- **Default provider is now `ollama`** everywhere (`DEFAULT_API_PROVIDER` in `apps/vscode/src/shared/api.ts`, and the webview `ApiOptions` fallback).
- Ollama continues to use the **native `/api/chat`** vendor (`sdk/packages/llms/src/providers/vendors/ollama.ts`) with `num_ctx` mapped from the configured context window.
- Ollama settings retained: base URL (`http://localhost:11434`), model id (free-form + `/api/tags`), context window (`32768`), request timeout (`30000` ms), optional API key for authenticated instances.

## Verified

- `bun install` succeeds on the slim tree.
- `bun run build:sdk` builds `@cline/shared`, `@cline/llms`, `@cline/agents`, `@cline/core` green.

## Intentionally retained (with rationale)

The internal multi-vendor plumbing inside `@cline/llms` (the models.dev generated catalog,
`BuiltInProviderId`, non-Ollama vendor factories) and the corresponding provider surfaces in
`@cline/core` are **kept** rather than deleted. They are woven through core's session/config/
storage layer via the `BuiltInProviderId` type and the generated catalog; removing them is a
large, high-risk cascade that would break the `@cline/core` build. Per the project rule
("when uncertain whether a core module is needed, keep it and document why"), these are
retained so the SDK stays buildable. Ollama is the only provider surfaced as the default and
the only one the product is configured and documented to use.

Further slimming (removing non-Ollama vendor factories and the webview provider picker /
per-vendor settings components) can be done incrementally with a green build at each step.
