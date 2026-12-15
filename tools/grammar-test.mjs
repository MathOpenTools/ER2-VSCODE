// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Enrique Pérez Herrero
// Copyright (c) 2026 MathOpenTools
// Grammar tests: run the scope assertions of test files on the grammars of
// package.json (and extra ones given with -g), with vscode-textmate.
//
// The test file format is vscode-tmgrammar-test's, which this replaces:
//
//   # SYNTAX TEST "source.er2" "description"
//   f = x^2
//   #    ^ keyword.operator.arithmetic.power.er2
//   sym x
//   # <--- keyword.other.sym.er2
//   s = "x^2"
//   #      ^ - keyword.operator.arithmetic.power.er2
//
// "^" marks columns of the last source line; "<---" its first columns (one
// per dash, after as many columns as "~"). The scopes before "-" must be in
// the token's scopes, in that order; the ones after it must not be there.
//
// Usage: node tools/grammar-test.mjs [-g grammar.json]... file...

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const tm = require("vscode-textmate");
const oniguruma = require("vscode-oniguruma");

const HEADER = /^(\S+)\s+SYNTAX\s+TEST\s+"([^"]+)"(?:\s+"([^"]+)")?\s*$/;
const SCOPES = String.raw`((?:\s*\w[-\w.]*)*)(?:\s*-)?((?:\s*\w[-\w.]*)*)\s*$`;
const UP = new RegExp(String.raw`^\s*((?:\^+\s*)+)` + SCOPES);
const LEFT = new RegExp(String.raw`^(\s*)<(~*)(-+)` + SCOPES);

const words = (s) => s.split(/\s+/).filter(Boolean);

/** Parse one assertion line (without its comment token) into ranges. */
export function parseAssertion(text, offset, where) {
  const up = text.trim().startsWith("^") ? UP.exec(text) : null;
  const left = up ? null : LEFT.exec(text);
  const m = up || left;
  if (!m) throw new Error(`${where}: invalid assertion`);
  const [scopes, exclude] = up ? [m[2], m[3]] : [m[4], m[5]];
  const need = words(scopes);
  const deny = words(exclude);
  if (!need.length && !deny.length) {
    throw new Error(`${where}: no scopes to check`);
  }
  if (left) {
    const from = m[2].length;
    return [{ from, to: from + m[3].length, need, deny }];
  }
  const ranges = [];
  for (const run of text.matchAll(/\^+/g)) {
    const from = offset + run.index;
    ranges.push({ from, to: from + run[0].length, need, deny });
  }
  return ranges;
}

/** Split a test file into its scope, source lines and assertions. */
export function parseTestFile(text, name = "test") {
  const lines = text.split(/\r?\n/);
  const head = HEADER.exec(lines[0] || "");
  if (!head) throw new Error(`${name}:1: expected '# SYNTAX TEST "scope"'`);
  const [, comment, scope] = head;
  const isAssertion = (s) =>
    s.startsWith(comment) && /^\s*(\^|<~*-+)/.test(s.slice(comment.length));
  const source = [];
  const checks = [];
  lines.slice(1).forEach((line, i) => {
    const where = `${name}:${i + 2}`;
    if (isAssertion(line) && source.length) {
      const body = line.slice(comment.length);
      for (const r of parseAssertion(body, comment.length, where)) {
        checks.push({ ...r, src: source.length - 1, where });
      }
    } else {
      source.push(line);
    }
  });
  return { scope, source, checks };
}

/** The scopes of ``need`` missing from ``have``, keeping their order. */
export function missing(need, have) {
  let j = 0;
  for (const s of have) if (j < need.length && s === need[j]) j++;
  return need.slice(j);
}

/** Return a vscode-textmate registry for the grammars of package.json. */
export async function registry(extra = [], config = "package.json") {
  const grammars = extra.map((p) => ({ path: p }));
  if (fs.existsSync(config)) {
    const dir = path.dirname(config);
    const pkg = JSON.parse(fs.readFileSync(config, "utf8"));
    for (const g of pkg.contributes?.grammars || []) {
      grammars.push({ ...g, path: path.join(dir, g.path) });
    }
  }
  const raw = {};
  const injections = {};
  for (const g of grammars) {
    const text = fs.readFileSync(g.path, "utf8");
    const grammar = tm.parseRawGrammar(text, g.path);
    const name = g.scopeName || grammar.scopeName;
    raw[name] = grammar;
    for (const target of g.injectTo || []) {
      (injections[target] ||= []).push(name);
    }
  }
  const wasm = require.resolve("vscode-oniguruma/release/onig.wasm");
  await oniguruma.loadWASM(fs.readFileSync(wasm).buffer);
  return new tm.Registry({
    onigLib: Promise.resolve({
      createOnigScanner: (p) => new oniguruma.OnigScanner(p),
      createOnigString: (s) => new oniguruma.OnigString(s),
    }),
    loadGrammar: async (scope) => raw[scope] ?? null,
    getInjections: (scope) => {
      const parts = scope.split(".");
      return parts.flatMap(
        (_, i) => injections[parts.slice(0, i + 1).join(".")] || [],
      );
    },
  });
}

/** Run one parsed test; return its failures as text. */
export async function runTest(reg, test) {
  const grammar = await reg.loadGrammar(test.scope);
  if (!grammar) throw new Error(`grammar not found: ${test.scope}`);
  const tokens = [];
  let stack = tm.INITIAL;
  for (const line of test.source) {
    const r = grammar.tokenizeLine(line, stack);
    tokens.push(r.tokens);
    stack = r.ruleStack;
  }
  const fails = [];
  for (const c of test.checks) {
    const hit = tokens[c.src].filter(
      (t) => c.from < t.endIndex && c.to > t.startIndex,
    );
    if (!hit.length && c.need.length) {
      fails.push(`${c.where}: no token at ${c.from}-${c.to}`);
    }
    for (const t of hit) {
      const lack = missing(c.need, t.scopes);
      const extra = c.deny.filter((s) => t.scopes.includes(s));
      if (lack.length || extra.length) {
        const text = test.source[c.src].slice(t.startIndex, t.endIndex);
        fails.push(
          `${c.where}: "${text}" (${t.startIndex}-${t.endIndex})` +
            (lack.length ? `\n  missing: ${lack.join(" ")}` : "") +
            (extra.length ? `\n  unexpected: ${extra.join(" ")}` : "") +
            `\n  actual: ${t.scopes.join(" ")}`,
        );
      }
    }
  }
  return fails;
}

async function main(argv) {
  const extra = [];
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "-g") extra.push(argv[++i]);
    else files.push(argv[i]);
  }
  if (!files.length) {
    console.error("usage: grammar-test.mjs [-g grammar.json]... file...");
    return 2;
  }
  const reg = await registry(extra);
  let failed = 0;
  for (const file of files) {
    const test = parseTestFile(fs.readFileSync(file, "utf8"), file);
    const fails = await runTest(reg, test);
    if (fails.length) {
      failed++;
      console.log(`✘ ${file}: ${fails.length} failed`);
      for (const f of fails) console.log(`  ${f.replace(/\n/g, "\n  ")}`);
    } else {
      console.log(`✓ ${file} (${test.checks.length} assertions)`);
    }
  }
  return failed ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = await main(process.argv.slice(2));
}
