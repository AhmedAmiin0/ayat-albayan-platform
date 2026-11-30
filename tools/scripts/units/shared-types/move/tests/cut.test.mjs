import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cutDeclaration } from '../cut.mjs';

test('cuts one exported interface with its doc comment and keeps the rest', () => {
  const text =
    "import type { Id } from '@ab/core';\n\n" +
    '/** A row. */\nexport interface Row {\n  id: Id;\n}\n\nexport type Other = string;\n';
  const cut = cutDeclaration(text, 'Row');
  assert.equal(cut.declaration, '/** A row. */\nexport interface Row {\n  id: Id;\n}\n');
  assert.equal(cut.text, "import type { Id } from '@ab/core';\n\nexport type Other = string;\n");
});

test('cuts an exported const and a type alias', () => {
  const text = "export const kinds = ['a', 'b'] as const;\nexport type Kind = 'a' | 'b';\n";
  assert.equal(cutDeclaration(text, 'Kind').declaration, "export type Kind = 'a' | 'b';\n");
  assert.equal(cutDeclaration(text, 'kinds').text, "export type Kind = 'a' | 'b';\n");
});

test('throws for a name the file does not export alone', () => {
  assert.throws(() => cutDeclaration('export type A = 1;\n', 'B'), /B is not declared/);
  assert.throws(
    () => cutDeclaration('export const a = 1, b = 2;\n', 'a'),
    /a shares its statement/,
  );
});
