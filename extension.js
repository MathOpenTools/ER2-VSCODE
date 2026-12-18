// SPDX-License-Identifier: MIT
// Organization: MathOpenTools
// Copyright (c) 2026 Enrique Pérez Herrero
// The "Insert ER2 Chunk" command: the button in the editor title bar of
// .qmd files and the command palette. The grammars need no code.

const vscode = require("vscode");

const CHUNK = "```{er2}\n$0\n```\n";

/** Insert an ER2 chunk on the current line, or below it if not empty. */
function insertChunk(editor) {
  const line = editor.document.lineAt(editor.selection.active.line);
  if (line.isEmptyOrWhitespace) {
    return editor.insertSnippet(
      new vscode.SnippetString(CHUNK),
      line.range.start,
    );
  }
  return editor.insertSnippet(
    new vscode.SnippetString("\n" + CHUNK),
    line.range.end,
  );
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerTextEditorCommand("er2.insertChunk", insertChunk),
  );
}

function deactivate() {}

module.exports = { activate, deactivate, insertChunk, CHUNK };
