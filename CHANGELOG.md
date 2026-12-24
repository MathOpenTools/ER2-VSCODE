# Changelog

All notable changes are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- A digit after a dot is not the start of a raw literal: `1.5r` (an error
  in ER2) is no longer coloured as `5r`. Tests for binary and octal raw
  literals, `x5r`, and `1E5` (not the constant E).

### Documentation

- README: one Node version (24), the VS Code and Positron versions tested,
  and what TextMate highlighting cannot know (names used as constants,
  where `sym` is a keyword, raw literals, f-strings).

### Added

- ER2 chunks in Quarto and Markdown: the code of a fenced block whose
  language is `er2` (```` ```{er2} ````, ```` ```er2 ````) is highlighted as
  ER2 (`syntaxes/er2.chunk.tmLanguage.json`, injected into Quarto's and
  Markdown's grammars), with tests on Quarto's grammar at a pinned commit
  (`tests/chunk.qmd`).
- *ER2: Insert ER2 Chunk*: a button with the ER2 tile in the editor title
  bar of `.qmd` files, Ctrl+Alt+Shift+I and the command palette insert an
  `{er2}` chunk (`extension.js`, the first code of the extension).
- Logo at the top of the README (`assets/img/logo.png`, 400 × 400); the
  extension icon stays the ER2 tile.

### Changed

- `Makefile` updated from the project template: `make version` prints the
  version of the package.
- REUSE 3.3: SPDX headers (MIT, Enrique Pérez Herrero and MathOpenTools)
  in every file that takes comments, `REUSE.toml` for the rest and the
  licence text in `LICENSES/`; `make lint` and CI run `reuse lint`. File
  headers name MathOpenTools on an `Organization` line, then the author on
  the `Copyright` line.
- The GitHub organization is now MathOpenTools: links, install
  commands and the documentation site (`mathopentools.github.io`) use the new
  name. Old GitHub links redirect; old documentation links do not.
- The publisher is now `MathOpenTools`, so the extension's identifier
  changes from `oeistools.er2-vscode` to `MathOpenTools.er2-vscode`. VS Code
  takes them for two extensions: if you installed 0.1.0, remove it first with
  `code --uninstall-extension oeistools.er2-vscode`.

### Security

- The grammar tests run with `tools/grammar-test.mjs`, a small runner on
  `vscode-textmate` in the same test format, instead of
  vscode-tmgrammar-test, which needed glob 7 (GHSA-c6wh-w8c3-cv3g) and has
  no newer release. Same results on `tests/` and on ER2's programs.
- Development tools: `@vscode/vsce` uses `minimatch` 11.0.8 or later
  (`overrides` in `package.json`), which fixes two moderate advisories.
  Nothing changes in the extension.

## [0.1.0] — 2026-12-09

First release, as a `.vsix` attached to the GitHub release (it is not on
any extension store).

### Added

- The extension's icon (`images/icon.png`, 256×256, made from ER2's
  `assets/er2-icon.svg`), shown in the extensions view.
- `oo`, `I`, `pi` and `E` are highlighted as constants (`constant.language.er2`), as Python's
  `True` and `None`; not after a dot (`pari.pi`). The same rule is in ER2's `er2.xml`.
- `make test-er2 ER2=<path>`: the grammar tested on every `.er2` program of an ER2 checkout,
  with assertions written by `tools/er2_syntax_tests.py`; CI runs it on ER2's `main` branch
  (0.10, 22 programs, 132 assertions, all passing). The README says how to install the
  `.vsix` in Positron, and which ER2 releases the grammar follows.
- The README shows the ER2 badge, linked to ER2's documentation.
- Three README badges: CI, the VS Code versions supported and the
  licence.
- The `er2` language for `.er2` files: Python's grammar plus the ER2 additions (`sym`, `^` as
  power, `^^` as XOR, raw literals such as `5r`), injected outside strings and comments.
- Language configuration: comments, brackets, auto-closing pairs and Python's indentation.
- Grammar tests (`tests/syntax.er2`, vscode-tmgrammar-test) and `make check` / `make build`.

### Fixed

- `sym` is highlighted as ER2's `docs/LANGUAGE.md` §3.5 R1 defines it: also after `:` and `;`
  (`if c: sym t`, `sym x; y = x^2`), and only when names that are not Python keywords follow and
  end the statement (`sym in names`, `sym x + 1`, `sym(x)` stay plain Python). Tests for each case.
- Prettier is a pinned devDependency (3.10.1), run with `npx`; CI no longer installs it globally.
