# SPDX-License-Identifier: MIT
# Organization: MathOpenTools
# Copyright (c) 2026 Enrique Pérez Herrero
# Project-specific make settings and targets (the repo owns this file).
# The Makefile (managed by the template) includes it first, so any
# *_CMD set here replaces the default for KIND=vscode; set it empty
# to mark a target as not applicable. Extra targets: add "## help".

# The grammar includes Python's (source.python), which VS Code ships.
# The tests need it too: the same file, from the VS Code release it
# was checked against (1.146.0), pinned by its sha256, out of git.
VSCODE_COMMIT := 69047191fc427f2f92828279aae1d90d8eeda7ab
PYTHON_GRAMMAR := tests/grammars/MagicPython.tmLanguage.json
PYTHON_GRAMMAR_SHA256 := ca981430eb3df004f4955bb7cba51ad06c4d8408d168c81eec7059d7d9aec5c8
# Quarto's grammar (text.html.quarto), for the tests of {er2} chunks in
# .qmd files: the file of the Quarto extension at a pinned commit.
QUARTO_COMMIT := 382fd0aaa8311d43ddddecd73b61861102695684
QUARTO_GRAMMAR := tests/grammars/quarto.tmLanguage
QUARTO_GRAMMAR_SHA256 := 90b5c8a15d919827c9648b8a074722c636b081baae2c1d7294918617591ced3c
SETUP_CMD := npm ci && $(MAKE) --no-print-directory vendor
# Prettier is a pinned devDependency (package.json), run with npx, never
# a global install: the same version here and in CI. Recursive "=" so
# JSON_FILES, set by the Makefile after this file, is used when it runs.
PRETTIER = npx --no-install prettier --print-width 79
FORMAT_CMD = $(PRETTIER) --write $(JSON_FILES) $(MJS_FILES)
MJS_FILES = $(wildcard tools/*.mjs tests/*.mjs)
LINT_CMD = for f in $(JSON_FILES); do \
           python3 -c "import json, sys; json.load(open(sys.argv[1]))" \
           "$$f"; done && \
           $(PRETTIER) --check $(JSON_FILES) $(MJS_FILES) && \
           uvx reuse lint -q
# Grammar tests with tools/grammar-test.mjs (vscode-textmate), and the
# tests of that runner.
TEST_CMD := $(MAKE) --no-print-directory vendor && \
            node tools/grammar-test.mjs -g $(PYTHON_GRAMMAR) tests/*.er2 && \
            node tools/grammar-test.mjs -g $(PYTHON_GRAMMAR) \
              -g $(QUARTO_GRAMMAR) tests/*.qmd && \
            node --test 'tests/*.test.mjs'

.PHONY: vendor
vendor: ## Download Python's and Quarto's grammars for the tests
	@mkdir -p $(dir $(PYTHON_GRAMMAR))
	@[ -f $(PYTHON_GRAMMAR) ] || curl -fsSL --retry 5 --retry-delay 10 \
		--retry-all-errors -o $(PYTHON_GRAMMAR) \
		"https://raw.githubusercontent.com/microsoft/vscode/$(VSCODE_COMMIT)/extensions/python/syntaxes/MagicPython.tmLanguage.json"
	@echo "$(PYTHON_GRAMMAR_SHA256)  $(PYTHON_GRAMMAR)" | sha256sum -c --quiet
	@[ -f $(QUARTO_GRAMMAR) ] || curl -fsSL --retry 5 --retry-delay 10 \
		--retry-all-errors -o $(QUARTO_GRAMMAR) \
		"https://raw.githubusercontent.com/quarto-dev/quarto/$(QUARTO_COMMIT)/apps/vscode/syntaxes/quarto.tmLanguage"
	@echo "$(QUARTO_GRAMMAR_SHA256)  $(QUARTO_GRAMMAR)" | sha256sum -c --quiet

# ER2's own programs as grammar tests: every .er2 file of an ER2
# checkout (ER2=path), with assertions on ER2's syntax written by
# tools/er2_syntax_tests.py. CI runs it on ER2's main branch.
ER2 ?=
ER2_TESTS := dist/er2-tests
.PHONY: test-er2
test-er2: vendor ## Test the grammar on ER2's programs (ER2=path to ER2)
	@[ -n "$(ER2)" ] || { echo "ER2=path to an ER2 checkout"; exit 2; }
	@python3 tools/er2_syntax_tests.py $(ER2_TESTS) \
	  $$(find "$(ER2)/examples" "$(ER2)/tests/examples" -name '*.er2' \
	     | sort)
	@node tools/grammar-test.mjs -g $(PYTHON_GRAMMAR) $(ER2_TESTS)/*.er2
