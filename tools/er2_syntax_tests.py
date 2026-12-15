# SPDX-License-Identifier: MIT
# Copyright (c) 2026 Enrique Pérez Herrero
# Copyright (c) 2026 MathOpenTools
"""Write grammar tests from ER2's own programs.

For each ``.er2`` program given, write a copy with assertion lines for
tools/grammar-test.mjs after every line that uses ER2's syntax: ``^``
(power), ``^^`` and ``^^=`` (XOR), ``sym`` and raw literals (``5r``).
Python's tokenizer finds them, as ER2's preparser does, so the test
checks the grammar against what ER2 programs really contain.  The
program's own comments get a ``.`` after ``#`` so that none reads as
an assertion.

    python3 tools/er2_syntax_tests.py OUT_DIR PROGRAM.er2...
"""

import io
import pathlib
import sys
import tokenize

POWER = "keyword.operator.arithmetic.power.er2"
XOR = "keyword.operator.bitwise.xor.er2"
SYM = "keyword.other.sym.er2"
RAW = "constant.numeric.raw.er2"
STARTS = (tokenize.NEWLINE, tokenize.NL, tokenize.INDENT, tokenize.DEDENT)


def marks(tokens):
    """Return {line index: [(column, length, scope)]} of ER2's syntax."""
    found = {}
    for i, t in enumerate(tokens):
        (row, col), s = t.start, t.string
        prev = tokens[i - 1] if i else None
        nxt = tokens[i + 1] if i + 1 < len(tokens) else None
        mark = None
        if t.type == tokenize.OP and s in ("^", "^="):
            if prev is not None and prev.string == "^" and (
                prev.end == (row, col)
            ):
                continue  # the second half of ^^ or ^^=
            if nxt is not None and nxt.string in ("^", "^=") and (
                nxt.start == (row, col + 1)
            ):
                mark = (col, 2 + (nxt.string == "^="), XOR)
            else:
                mark = (col, len(s), POWER)
        elif (
            t.type == tokenize.NAME
            and s == "sym"
            and nxt is not None
            and nxt.type == tokenize.NAME
            and (prev is None or prev.type in STARTS or prev.string in ":;")
        ):
            mark = (col, 3, SYM)
        elif (
            t.type == tokenize.NUMBER
            and nxt is not None
            and nxt.type == tokenize.NAME
            and nxt.string == "r"
            and nxt.start == t.end
        ):
            mark = (col, len(s) + 1, RAW)
        if mark:
            found.setdefault(row - 1, []).append(mark)
    return found


def test_case(name, text):
    """Return the text of the test case for one program."""
    tokens = list(tokenize.generate_tokens(io.StringIO(text).readline))
    found = marks(tokens)
    # assertions only after a line that ends a logical line
    ends = {t.start[0] - 1 for t in tokens if t.type == tokenize.NEWLINE}
    body = [f'# SYNTAX TEST "source.er2" "{name}"']
    for n, line in enumerate(text.splitlines()):
        stripped = line.lstrip()
        if stripped.startswith("#"):
            line = line[: len(line) - len(stripped)] + "# ." + stripped[1:]
        body.append(line)
        if n in ends:
            for col, length, scope in found.get(n, []):
                if col == 0:
                    body.append(f"# <{'-' * length} {scope}")
                else:
                    body.append(f"#{' ' * (col - 1)}{'^' * length} {scope}")
    return "\n".join(body) + "\n"


def main():
    """Write one test case per program; print how many assertions."""
    out = pathlib.Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    total = 0
    for i, path in enumerate(sys.argv[2:]):
        program = pathlib.Path(path)
        text = test_case(program.name, program.read_text(encoding="utf-8"))
        total += sum(
            1 for line in text.splitlines()[1:] if line.endswith(".er2")
        )
        (out / f"{i:03d}-{program.name}").write_text(text, encoding="utf-8")
    print(f"{len(sys.argv) - 2} programs, {total} assertions")


if __name__ == "__main__":
    main()
