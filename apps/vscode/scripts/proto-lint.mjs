#!/usr/bin/env node
// Cross-platform replacement for scripts/proto-lint.sh.
//
// The old shell script required `bash`, `buf`, and `grep`, none of which exist
// by default on Windows (PowerShell), so `bun run package` failed there. This
// script runs the same checks using Node so it works on every platform:
//
//  1. `buf lint` / `buf format` are run *only if* the `buf` CLI is installed,
//     and are best-effort (non-fatal) — mirroring the original script, which
//     used `set -u` (not `set -e`) so a missing/failing `buf` never failed it.
//  2. The RPC-name check (no repeated capital letters, see cline/cline#7054) is
//     reimplemented in pure JS, so it always runs and is the only hard failure.

import { execFileSync } from "node:child_process"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const protoDir = resolve(__dirname, "..", "proto")

/** True if the `buf` CLI is available on PATH. */
function hasBuf() {
	try {
		execFileSync("buf", ["--version"], { stdio: "ignore" })
		return true
	} catch {
		return false
	}
}

/** Best-effort `buf` checks — never fail the script (matches the old `set -u`). */
function runBuf() {
	if (!hasBuf()) {
		console.log("proto-lint: `buf` CLI not found on PATH — skipping buf lint/format.")
		return
	}
	try {
		execFileSync("buf", ["lint"], { stdio: "inherit", cwd: protoDir })
	} catch {
		// non-fatal, mirroring the original script
	}
	try {
		execFileSync("buf", ["format", "-w", "--exit-code"], { stdio: "inherit", cwd: protoDir })
	} catch {
		console.log("Proto files were formatted")
	}
}

/** Recursively collect every `*.proto` file under `dir`. */
function collectProtoFiles(dir) {
	const out = []
	for (const entry of readdirSync(dir)) {
		const full = join(dir, entry)
		if (statSync(full).isDirectory()) {
			out.push(...collectProtoFiles(full))
		} else if (entry.endsWith(".proto")) {
			out.push(full)
		}
	}
	return out
}

// Forbid repeated capital letters in RPC declarations. Equivalent to the
// original `grep -rn "rpc .*[A-Z][A-Z].*[(]" --include="*.proto"`.
const RPC_BAD_NAME = /rpc .*[A-Z][A-Z].*\(/

function checkRpcNames() {
	const violations = []
	for (const file of collectProtoFiles(protoDir)) {
		const lines = readFileSync(file, "utf8").split(/\r?\n/)
		lines.forEach((line, i) => {
			if (RPC_BAD_NAME.test(line)) {
				violations.push(`${file}:${i + 1}:${line}`)
			}
		})
	}
	if (violations.length > 0) {
		for (const v of violations) {
			console.error(v)
		}
		// See https://github.com/cline/cline/pull/7054
		console.error("Error: Proto RPC names cannot contain repeated capital letters")
		process.exit(1)
	}
}

runBuf()
checkRpcNames()
