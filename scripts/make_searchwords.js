#!/usr/bin/env node
// Builds site/searchwords.js from the comments on the "search-misses" issue (posted by api/learn.js
// when someone reports a search that didn't find the right specialty). A word goes in once at least
// MIN_REPORTS comments agree on the same search and specialty, and the specialty still exists.
// These words only help search find a specialty; they never change guide text.
// To remove one: delete its comments on the issue, then run the Learn words workflow again.
// Usage: node scripts/make_searchwords.js comments.json data/guide.json > site/searchwords.js
"use strict";
const fs = require("fs");
const { cleanSearch } = require("../api/learn.js");
const MIN_REPORTS = 2, MAX = 1000;

const comments = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const guide = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const ids = new Set(guide.specialties.map((s) => s.id));
const names = new Set(guide.specialties.map((s) => s.name.toLowerCase()));

const votes = new Map();
for (const c of comments) {
  const m = /```json\s*([\s\S]*?)```/.exec(String(c.body || ""));
  if (!m) continue;
  let x; try { x = cleanSearch(JSON.parse(m[1])); } catch (e) { continue; }
  if (!x || !ids.has(x.id) || names.has(x.q)) continue;
  const k = x.q + "\t" + x.id;
  votes.set(k, (votes.get(k) || 0) + 1);
}
const out = [...votes].filter(([, n]) => n >= MIN_REPORTS).sort((a, b) => b[1] - a[1]).slice(0, MAX)
  .map(([k]) => k.split("\t")).sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));

process.stdout.write(
  "/* Search words people reported when search missed: [what they typed, specialty id].\n" +
  " * Built by .github/workflows/learn.yml (scripts/make_searchwords.js) from the \"search-misses\" issue once\n" +
  " * " + MIN_REPORTS + " reports agree. Search only: guide text is never changed. Don't hand-edit: to remove one, delete\n" +
  " * its comments on the issue and run the workflow again. Hand-kept words live in SEARCH_ALIASES in app.js. */\n" +
  "window.SEARCH_WORDS = " + (out.length ? "[\n" + out.map((p) => "  " + JSON.stringify(p)).join(",\n") + "\n]" : "[]") + ";\n");
