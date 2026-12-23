// The restore check runs docs/backups.md itself: these are the rules for reading its commands.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { restoreSteps } from '../doc-steps.mjs';

const DOC = `# Title

\`\`\`sh
echo not a restore step
\`\`\`

## Restore

1. Decrypt:
   \`\`\`sh title="decrypt"
   age -d
     indented
   \`\`\`
2. Prose with \`inline code\`.
   \`\`\`sh
   pg_restore
   \`\`\`

   \`\`\`sql
   select 'not a shell step';
   \`\`\`

### An older copy

\`\`\`sh title="decrypt"
age -d old
\`\`\`

## Monthly restore test

\`\`\`sh
echo not a restore step either
\`\`\`
`;

test('the shell blocks of «Restore», in order, without their list indentation', () => {
  assert.deepEqual(restoreSteps(DOC), [
    { title: 'decrypt', code: 'age -d\n  indented\n' },
    { title: 'step 2', code: 'pg_restore\n' },
  ]);
});

test('an older copy: the same steps, with the blocks its section names replaced', () => {
  assert.deepEqual(restoreSteps(DOC, { older: true }), [
    { title: 'decrypt', code: 'age -d old\n' },
    { title: 'step 2', code: 'pg_restore\n' },
  ]);
});

test('a replacement for a step «Restore» does not have is an error, not a silent skip', () => {
  const doc = DOC.replace('title="decrypt"\nage -d old', 'title="decript"\nage -d old');
  assert.throws(() => restoreSteps(doc, { older: true }), /decript/);
});

test('a missing section or a section without commands is an error', () => {
  assert.throws(() => restoreSteps('# Title\n'), /## Restore/);
  assert.throws(() => restoreSteps('## Restore\n\nprose\n'), /## Restore/);
  assert.throws(
    () => restoreSteps(DOC.replace('### An older', '### Another'), { older: true }),
    /older copy/,
  );
});
