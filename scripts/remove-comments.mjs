#!/usr/bin/env node
/**
 * remove-comments.mjs
 * Strips all comments from JS/TS/TSX/MJS and CSS source files.
 * Uses a state-machine approach to avoid mangling strings or URLs.
 *
 * Usage:
 *   node scripts/remove-comments.mjs           # dry-run (prints what would change)
 *   node scripts/remove-comments.mjs --write   # writes changes to disk
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join, extname, relative } from "path";

const WRITE_MODE = process.argv.includes("--write");
const ROOT = new URL("..", import.meta.url).pathname.replace(
  /^\/([A-Z]:)/,
  "$1",
);

const SOURCE_DIRS = ["src", "netlify/functions", "scripts"];
const JS_EXTS = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs"]);
const CSS_EXTS = new Set([".css"]);

// ---------------------------------------------------------------------------
// JS/TS comment stripper (state machine)
// ---------------------------------------------------------------------------
function stripJsComments(code) {
  let result = "";
  let i = 0;
  const len = code.length;

  while (i < len) {
    const ch = code[i];

    // ── String literals ──────────────────────────────────────────────────
    if (ch === '"' || ch === "'") {
      result += code[i++];
      while (i < len) {
        if (code[i] === "\\") {
          result += code[i++]; // backslash
          if (i < len) result += code[i++]; // escaped char
        } else if (code[i] === ch) {
          result += code[i++]; // closing quote
          break;
        } else {
          result += code[i++];
        }
      }
      continue;
    }

    // ── Template literals ────────────────────────────────────────────────
    if (ch === "`") {
      result += code[i++];
      let depth = 0;
      while (i < len) {
        if (code[i] === "\\") {
          result += code[i++];
          if (i < len) result += code[i++];
        } else if (code[i] === "$" && code[i + 1] === "{") {
          result += code[i++];
          result += code[i++];
          depth++;
        } else if (code[i] === "}" && depth > 0) {
          result += code[i++];
          depth--;
        } else if (code[i] === "`" && depth === 0) {
          result += code[i++];
          break;
        } else {
          result += code[i++];
        }
      }
      continue;
    }

    // ── Multi-line comment  /* ... */ ────────────────────────────────────
    if (ch === "/" && code[i + 1] === "*") {
      i += 2;
      while (i < len) {
        if (code[i] === "*" && code[i + 1] === "/") {
          i += 2;
          break;
        }
        // Preserve newlines so line numbers stay intact
        if (code[i] === "\n") result += "\n";
        i++;
      }
      continue;
    }

    // ── Single-line comment  // ... ──────────────────────────────────────
    if (ch === "/" && code[i + 1] === "/") {
      i += 2;
      while (i < len && code[i] !== "\n") i++;
      // The newline character is handled in the next loop iteration
      continue;
    }

    result += code[i++];
  }

  return result;
}

// ---------------------------------------------------------------------------
// CSS comment stripper  /* ... */  only
// ---------------------------------------------------------------------------
function stripCssComments(code) {
  let result = "";
  let i = 0;
  const len = code.length;

  while (i < len) {
    if (code[i] === "/" && code[i + 1] === "*") {
      i += 2;
      while (i < len) {
        if (code[i] === "*" && code[i + 1] === "/") {
          i += 2;
          break;
        }
        if (code[i] === "\n") result += "\n";
        i++;
      }
      continue;
    }
    result += code[i++];
  }

  return result;
}

// ---------------------------------------------------------------------------
// Clean up: trim trailing whitespace on each line and collapse blank lines
// ---------------------------------------------------------------------------
function cleanUp(code) {
  return (
    code
      .split("\n")
      .map((line) => line.trimEnd())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n") // max two consecutive blank lines
      .trimEnd() + "\n"
  );
}

// ---------------------------------------------------------------------------
// Walk directories and collect files
// ---------------------------------------------------------------------------
function walk(dir, files = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return files;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      walk(full, files);
    } else {
      const ext = extname(full);
      if (JS_EXTS.has(ext) || CSS_EXTS.has(ext)) files.push(full);
    }
  }
  return files;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
const allFiles = SOURCE_DIRS.flatMap((d) => walk(join(ROOT, d)));

// Exclude this script itself
const thisFile = new URL(import.meta.url).pathname
  .replace(/^\/([A-Z]:)/, "$1")
  .replace(/\//g, "\\");

let changed = 0;

for (const file of allFiles) {
  if (file.replace(/\//g, "\\") === thisFile) continue;

  const original = readFileSync(file, "utf8");
  const ext = extname(file);

  let stripped;
  if (JS_EXTS.has(ext)) {
    stripped = cleanUp(stripJsComments(original));
  } else if (CSS_EXTS.has(ext)) {
    stripped = cleanUp(stripCssComments(original));
  } else {
    continue;
  }

  if (stripped === original) continue;

  const rel = relative(ROOT, file);
  console.log(`${WRITE_MODE ? "Updated" : "[dry-run]"}: ${rel}`);
  changed++;

  if (WRITE_MODE) {
    writeFileSync(file, stripped, "utf8");
  }
}

if (changed === 0) {
  console.log("No comments found — nothing to do.");
} else if (!WRITE_MODE) {
  console.log(
    `\n${changed} file(s) would be modified. Run with --write to apply.`,
  );
} else {
  console.log(`\n${changed} file(s) updated.`);
}
