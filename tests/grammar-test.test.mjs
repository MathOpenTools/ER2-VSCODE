// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Enrique Pérez Herrero
// Copyright (c) 2026 MathOpenTools
// Tests of tools/grammar-test.mjs, the grammar test runner.
import assert from "node:assert/strict";
import test from "node:test";

import {
  missing,
  parseAssertion,
  parseTestFile,
} from "../tools/grammar-test.mjs";

test("^ marks columns after the comment token", () => {
  assert.deepEqual(parseAssertion("    ^^ a.b - c", 1, "t"), [
    { from: 5, to: 7, need: ["a.b"], deny: ["c"] },
  ]);
});

test("several runs of ^ share the scopes", () => {
  const r = parseAssertion(" ^ ^^ a", 1, "t");
  assert.deepEqual(
    r.map((x) => [x.from, x.to]),
    [
      [2, 3],
      [4, 6],
    ],
  );
});

test("<--- marks the first columns, after the ~", () => {
  assert.deepEqual(parseAssertion(" <~~--- - a", 1, "t"), [
    { from: 2, to: 5, need: [], deny: ["a"] },
  ]);
});

test("an assertion without scopes is an error", () => {
  assert.throws(() => parseAssertion(" ^^", 1, "f:3"), /f:3/);
});

test("assertions go with the last source line", () => {
  const t = parseTestFile('# SYNTAX TEST "s"\na\nb\n# ^ x\n#  ^ y\n');
  assert.equal(t.scope, "s");
  assert.deepEqual(t.source, ["a", "b", ""]);
  assert.deepEqual(
    t.checks.map((c) => [c.src, c.from, c.need[0], c.where]),
    [
      [1, 2, "x", "test:4"],
      [1, 3, "y", "test:5"],
    ],
  );
});

test("required scopes must appear in order", () => {
  assert.deepEqual(missing(["a", "c"], ["a", "b", "c"]), []);
  assert.deepEqual(missing(["c", "a"], ["a", "b", "c"]), ["a"]);
});
