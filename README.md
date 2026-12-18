# ER2 for VS Code

<p align="center">
  <img src="assets/img/logo.png" alt="ER2 for VS Code logo" width="320">
</p>

[![CI](https://github.com/MathOpenTools/ER2-VSCODE/actions/workflows/ci.yml/badge.svg)](https://github.com/MathOpenTools/ER2-VSCODE/actions/workflows/ci.yml)
[![VS Code](https://img.shields.io/badge/VS%20Code-%E2%89%A5%201.80-blue)](https://code.visualstudio.com/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
<a href="https://mathopentools.github.io/ER2/"><img src="https://raw.githubusercontent.com/MathOpenTools/ER2/main/assets/er2-badge.png" alt="ER2 — mathematical Python" height="20"></a>

Syntax highlighting for [ER2](https://github.com/MathOpenTools/ER2), mathematical Python, in
`.er2` files and in the ER2 chunks of Quarto documents, with a button to insert them.

ER2 is a superset of Python, and so is this grammar: an `.er2` file is highlighted with VS Code's
own Python grammar, plus the additions of ER2's language (its
[specification](https://github.com/MathOpenTools/ER2/blob/main/docs/LANGUAGE.md), section 3) and the
constants of its prelude:

| ER2 | Highlighted as |
| --- | --- |
| `sym x, y` | a keyword, at the start of a statement |
| `x^2`, `a ^= 2` | the power operator (in Python `^` is XOR) |
| `a ^^ b`, `a ^^= b` | XOR |
| `5r`, `0x1Fr`, `1_000r` | a raw literal |
| `oo`, `I`, `pi`, `E` | a constant, as `True` and `None` (not `pari.pi`, an attribute) |

Inside strings and comments nothing changes, as in ER2's preparser: `"a^b"` is just text. The
rules are injected into Python's grammar, so they apply inside brackets and function bodies too.

It is the same set of rules as `examples/er2.xml`, the highlighting ER2 uses in Quarto documents.

## ER2 chunks in Quarto

In Quarto (`.qmd`) and Markdown files, the code of an ER2 chunk is highlighted with the same
rules: a fenced block whose language is `er2`, as ```` ```{er2} ````, ```` ```{er2 label="x"} ````
or ```` ```er2 ````. Other chunks, and the text around them, are not touched. In `.qmd` files it
needs the [Quarto extension](https://marketplace.visualstudio.com/items?itemName=quarto.quarto),
which Positron includes.

To insert a chunk in a `.qmd` file, press the ER2 button (the `^2` tile) in the editor title bar,
or Ctrl+Alt+Shift+I (Cmd+Alt+Shift+I on macOS), or run *ER2: Insert ER2 Chunk* from the command
palette. It writes ```` ```{er2} ```` and its closing fence on the current line, or below it if
the line is not empty, and leaves the cursor inside.

## Install

The extension is not on any extension store. Download `er2-vscode-<version>.vsix` from a
[release](https://github.com/MathOpenTools/ER2-VSCODE/releases) and run:

```sh
code --install-extension er2-vscode-0.1.0.vsix
```

The same file installs in [Positron](https://positron.posit.co/), which is built on VS Code
(1.111 in Positron 2026.06), with `positron --install-extension er2-vscode-0.1.0.vsix`, and in
VSCodium or Cursor the same way. In any of them, *Extensions* → `…` → *Install from VSIX…* does
it too.

## Compatibility

The grammar follows ER2's syntax, which has not changed since ER2 0.7 (the stable table of
section 3 of the specification). CI checks it on every `.er2` program of ER2's `main` branch,
the release being prepared included (0.10), besides its own tests.

Tested in VS Code 1.148 and Positron 2026.06 (the extension declares VS Code
1.80 or later).

### What the highlighting cannot know

The grammar is TextMate: it colours the text as written, line by line, and
does not know what a name means at that point. So:

- `oo`, `I`, `pi` and `E` are coloured as constants also where the program
  uses them as names: `pi = 3`, or `f(E=1)`. Not after a dot (`pari.pi`)
  and not inside longer names (`Euler`).
- `sym` is the keyword only at the start of a statement (line start, after
  `:` or `;`) and followed by names; `sym(x)`, `sym = 3` and `(sym)` are
  ordinary names.
- A raw literal (`5r`, `0x1Fr`) is an integer: `1.5r` is not coloured as
  one (ER2 rejects it too).
- Strings and comments are never touched; the expressions inside an
  f-string are (`f"{x^2}"` shows `^` as power).

## Develop

Requires Node 24 (`.nvmrc`; `package.json` asks for 24 or later).

```sh
make setup    # npm ci, and Python's grammar for the tests (pinned, sha256)
make check    # JSON and Prettier, then the grammar tests (tests/*.er2)
make build    # the .vsix, in dist/
make test-er2 ER2=../ER2   # the grammar on every .er2 program of an ER2 checkout
```

The tests run with `tools/grammar-test.mjs`, on
[vscode-textmate](https://github.com/microsoft/vscode-textmate), the tokenizer of VS Code, in the
format of [vscode-tmgrammar-test](https://github.com/PanAeon/vscode-tmgrammar-test):
each assertion line in `tests/syntax.er2` names the scope expected under the `^` marks above it.
`make test-er2` writes those lines itself (`tools/er2_syntax_tests.py`): Python's tokenizer finds
every `^`, `^^`, `sym` and raw literal of ER2's programs, as ER2's preparser does.

## Licence

(c) Enrique Pérez Herrero. MIT, see [`LICENSE`](LICENSE).
