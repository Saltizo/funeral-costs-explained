#!/usr/bin/env node
// Content compliance linter: enforces AGENTS.md rules on content/*.md.
// Usage: node software/site/check.js   (exit 1 on errors, 0 on pass/warnings)
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const CONTENT_DIR = path.join(ROOT, "content");

// --- AGENTS.md §9: banned phrases in customer copy ---
const BANNED_PHRASES = [
  "in these difficult times",
  "specialize in",
  "limited time",
  "act now",
  "don't miss",
  "do not miss",
  "last chance",
  "hurry",
];

const REQUIRED_FRONTMATTER = ["title", "keywords", "status", "owner", "date", "sources"];
const DISCLAIMER = /not legal, medical, or financial advice/i;

function parseFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { meta: null, body: raw };
  const meta = {};
  let currentList = null;
  for (const line of m[1].split("\n")) {
    if (/^\s*-\s/.test(line) && currentList) {
      meta[currentList].push(line.replace(/^\s*-\s*/, ""));
      continue;
    }
    const kv = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const val = kv[2];
    if (val === "") {
      currentList = key;
      meta[key] = [];
    } else if (val.startsWith("[") && val.endsWith("]")) {
      meta[key] = val.slice(1, -1).split(",").map((s) => s.trim().replace(/^"(.*)"$/, "$1")).filter(Boolean);
      currentList = null;
    } else {
      meta[key] = val.replace(/^"(.*)"$/, "$1");
      currentList = null;
    }
  }
  return { meta, body: raw.slice(m[0].length) };
}

function lintFile(file) {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
  const { meta, body } = parseFrontmatter(raw);
  const errors = [];
  const warnings = [];

  if (!meta) {
    errors.push("missing front matter");
    return { file, errors, warnings };
  }

  // required keys
  for (const key of REQUIRED_FRONTMATTER) {
    if (meta[key] === undefined || meta[key] === "" ||
        (Array.isArray(meta[key]) && meta[key].length === 0)) {
      errors.push(`front matter missing or empty: ${key}`);
    }
  }
  if (meta.date && !/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) {
    errors.push(`date not YYYY-MM-DD: ${meta.date}`);
  }
  if (meta.status && !["draft", "published"].includes(meta.status)) {
    warnings.push(`unusual status value: ${meta.status}`);
  }
  if (meta.keywords && (!Array.isArray(meta.keywords) || meta.keywords.length === 0)) {
    errors.push("keywords must be a non-empty list");
  }

  // sources: at least one, each should carry a date signal (§6.4 cited facts)
  const sources = Array.isArray(meta.sources) ? meta.sources : [];
  if (sources.length === 0) {
    errors.push("no sources listed");
  }
  for (const s of sources) {
    if (!/\d{4}|accessed/i.test(s)) {
      warnings.push(`source without a year or access date: "${s.slice(0, 60)}..."`);
    }
  }

  // §9 banned phrases (case-insensitive, whitespace-normalized so a phrase
  // wrapped across source lines still matches)
  const flat = body.replace(/\s+/g, " ").toLowerCase();
  for (const phrase of BANNED_PHRASES) {
    if (flat.includes(phrase)) {
      errors.push(`banned phrase (§9): "${phrase}"`);
    }
  }

  // §9: never use em-dashes (owner rule, 2026-12-09). Check the whole
  // file including front matter; en-dashes are also banned for the same
  // reason (price ranges use a plain hyphen or "to").
  if (raw.includes("—")) {
    errors.push("em-dash used (§9 bans them; use commas, periods, colons, or parentheses)");
  }
  if (raw.includes("–")) {
    errors.push("en-dash used (§9: price ranges use a plain hyphen or \"to\")");
  }

  // §9 no exclamation marks in customer copy
  if (body.includes("!")) {
    errors.push("exclamation mark in body (§9 bans them in customer copy)");
  }

  // required disclaimer (whitespace-normalized)
  if (!DISCLAIMER.test(flat)) {
    errors.push("missing not-advice disclaimer (§2)");
  }

  // §9: "what to do, in what order": ordered list expected
  if (!/^\d+\.\s/m.test(body)) {
    warnings.push("no ordered steps found (§9 wants what to do, in what order)");
  }

  // internal links point to real content files
  const linkRe = /\]\((\d{3}-[a-z0-9-]+\.md)\)/g;
  let m2;
  while ((m2 = linkRe.exec(body)) !== null) {
    if (!fs.existsSync(path.join(CONTENT_DIR, m2[1]))) {
      errors.push(`broken internal link: ${m2[1]}`);
    }
  }

  return { file, errors, warnings };
}

function main() {
  const files = fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith(".md")).sort();
  if (files.length === 0) {
    console.error("check.js: no content files found");
    process.exit(1);
  }

  let fail = false;
  for (const file of files) {
    const { errors, warnings } = lintFile(file);
    if (errors.length === 0 && warnings.length === 0) {
      console.log(`PASS  ${file}`);
    } else if (errors.length === 0) {
      console.log(`PASS  ${file}  (${warnings.length} warning${warnings.length > 1 ? "s" : ""})`);
      for (const w of warnings) console.log(`        warn: ${w}`);
    } else {
      fail = true;
      console.log(`FAIL  ${file}`);
      for (const e of errors) console.log(`        error: ${e}`);
      for (const w of warnings) console.log(`        warn: ${w}`);
    }
  }

  // products/: lighter pass for customer-facing copy (dashes, banned
  // phrases, exclamation marks). Product files carry their own front-matter
  // shape (type/owner/date/source_article), so no required-keys check here.
  const productsDir = path.join(ROOT, "products");
  let productCount = 0;
  if (fs.existsSync(productsDir)) {
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.name.endsWith(".md")) {
          productCount++;
          const raw = fs.readFileSync(full, "utf8");
          const flat = raw.replace(/\s+/g, " ").toLowerCase();
          const errs = [];
          if (raw.includes("—")) errs.push("em-dash used (§9 bans them)");
          if (raw.includes("–")) errs.push("en-dash used (§9: use a plain hyphen or \"to\")");
          for (const phrase of BANNED_PHRASES) {
            if (flat.includes(phrase)) errs.push(`banned phrase (§9): "${phrase}"`);
          }
          if (raw.includes("!")) errs.push("exclamation mark (§9 bans them in customer copy)");
          const rel = path.relative(ROOT, full);
          if (errs.length === 0) {
            console.log(`PASS  ${rel}`);
          } else {
            fail = true;
            console.log(`FAIL  ${rel}`);
            for (const e of errs) console.log(`        error: ${e}`);
          }
        }
      }
    };
    walk(productsDir);
  }

  console.log(`\n${files.length} article(s) + ${productCount} product file(s) checked.`);
  if (fail) {
    console.error("Compliance check FAILED. Fix errors before deploying.");
    process.exit(1);
  }
  console.log("Compliance check passed.");
}

main();
