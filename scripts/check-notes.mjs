#!/usr/bin/env node
// Checks the content tree for the things that rot silently:
//   1. Every [[wikilink]] resolves to a real note.
//   2. Filenames are lowercase kebab-case with no "#", space, or underscore.
//   3. Every rule note has all five required headings.
//   4. No note is an orphan (nothing links to it).
//
// Exit code 1 if any check fails. Run: node scripts/check-notes.mjs

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, basename, extname } from "node:path";

const CONTENT = "content";

// Notes that are landing pages or dated records use their own shape,
// so the five-heading rule does not apply to them.
const SHAPE_EXEMPT = (path) =>
  basename(path) === "index.md" ||
  path.startsWith("content/decisions/") ||
  path.startsWith("content/checklists/") ||
  path.startsWith("content/articles/til/") ||
  path === "content/glossary.md";

const REQUIRED_HEADINGS = [
  "## Why",
  "## Do this",
  "## Not this",
  "## When this does not apply",
  "## Where this came from",
];

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(CONTENT).filter((f) => extname(f) === ".md");
const problems = [];

// Build the set of link targets Quartz can resolve. markdownLinkResolution is
// "shortest", so both the bare basename and the content-relative path work.
const targets = new Set();
for (const file of files) {
  const rel = relative(CONTENT, file).replace(/\.md$/, "");
  targets.add(rel);
  targets.add(basename(rel));
}

const linkedTo = new Set();

for (const file of files) {
  const text = readFileSync(file, "utf8");

  // 2. Filename convention.
  const name = basename(file);
  if (/[A-Z]/.test(name) || /[ _#]/.test(name)) {
    problems.push(`${file}: filename must be lowercase kebab-case (no space, underscore, or "#")`);
  }

  // 1. Wikilinks resolve. Strip the |alias and the #heading before matching.
  for (const match of text.matchAll(/\[\[([^\]]+)\]\]/g)) {
    // Split on the alias pipe, which is written "\|" inside a markdown table.
    const target = match[1].split(/\\?\|/)[0].split("#")[0].trim();
    if (!target) continue;
    linkedTo.add(target);
    linkedTo.add(basename(target));
    if (!targets.has(target)) {
      problems.push(`${file}: broken wikilink [[${target}]]`);
    }
  }

  // 3. Note shape.
  if (!SHAPE_EXEMPT(file)) {
    const missing = REQUIRED_HEADINGS.filter((h) => !text.includes(`\n${h}\n`));
    if (missing.length > 0) {
      problems.push(`${file}: missing heading(s): ${missing.join(", ")}`);
    }
  }
}

// 4. Orphans. The homepage is reachable by definition.
for (const file of files) {
  const rel = relative(CONTENT, file).replace(/\.md$/, "");
  if (rel === "index") continue;
  if (!linkedTo.has(rel) && !linkedTo.has(basename(rel))) {
    problems.push(`${file}: orphan — no note links to it`);
  }
}

console.log(`Checked ${files.length} notes in ${CONTENT}/`);

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):\n`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}

console.log("All checks passed.");
