# Building a `.vsix`

How to build this VS Code extension into an installable `.vsix` file.

> There is no single `bun run` script that emits a `.vsix` directly. The
> `package` script only produces the esbuild bundle (`dist/extension.js`); you
> then run `vsce package` on top of it.

## Prerequisites

- **Bun** 1.3.13 (package manager + task runner)
- **Node** >= 22
- **VS Code** (for installing/testing the result)

## 1. Build the production bundle

From the repo root, install deps and build the SDK, then build the extension:

```bash
bun install
bun run build:sdk
cd apps/vscode
bun run package
```

`bun run package` type-checks, builds the webview UI, lints, and produces the
production `dist/extension.js`:

```jsonc
"package": "bun run check-types && bun run build:webview && bun run lint && bun esbuild.mjs --production"
```

> If `check-types` fails with missing generated proto files, run
> `bun run protos` first, then retry — codegen is a prerequisite for the
> type-check step.

## 2. Package into a `.vsix` with `vsce`

Still inside `apps/vscode`:

```bash
bunx @vscode/vsce package --no-dependencies --out cline.vsix
```

- `vsce` is not a listed dependency (CI assumes it is installed globally), so
  `bunx @vscode/vsce` fetches it on demand. To install it once instead:
  `bun add -g @vscode/vsce`, then run `vsce package --no-dependencies`.
- **`--no-dependencies` is required.** The extension is fully esbuild-bundled
  and the `@cline/*` workspace deps are symlinks pointing outside the package,
  so `vsce` must not walk `node_modules`.
- `--out cline.vsix` names the output. Omit it and `vsce` uses
  `<name>-<version>.vsix` (e.g. `claude-dev-4.0.0.vsix`, from `name`/`version`
  in `package.json`).
- If `vsce` reports a false-positive detected secret in the bundle, add
  `--allow-package-secrets sendgrid` (this is what the repo's own publish flow
  in `scripts/publish-nightly.mjs` does).

## 3. Install the `.vsix`

Command line:

```bash
code --install-extension cline.vsix
```

Or in VS Code: **Extensions** panel -> `...` menu -> **Install from VSIX...** ->
pick the file.

## Notes

- You do **not** need `vsce` publish credentials (`VSCE_PAT`) to package a local
  `.vsix` — that token is only for publishing to the Marketplace.
- The repo's own packaging invocation lives in
  `apps/vscode/scripts/publish-nightly.mjs` (`packageExtension`) if you want the
  full flag set used in CI.
