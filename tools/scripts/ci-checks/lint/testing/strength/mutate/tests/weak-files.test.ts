import assert from 'node:assert/strict';
import { test } from 'node:test';
import { weakFiles, weakReport } from '../weak-files.ts';

const file = (...statuses: string[]) => ({ mutants: statuses.map((status) => ({ status })) });

test('every file below the limit is named, the weakest first', () => {
  const report = {
    files: {
      'src/ok.ts': file('Killed', 'Killed', 'Killed', 'Timeout', 'Survived'),
      'src/half.ts': file('Killed', 'Survived', 'RuntimeError', 'Ignored'),
      'src/none.ts': file('NoCoverage'),
      'src/empty.ts': file('CompileError'),
    },
  };
  assert.deepEqual(weakFiles(report), [
    { file: 'src/none.ts', score: 0 },
    { file: 'src/half.ts', score: 50 },
  ]);
});

test('the summary has a line for each, or says that there is none', () => {
  assert.deepEqual(weakReport([{ file: 'src/a.ts', score: 66.666 }]), [
    '| File below 80 % | Mistakes noticed % |',
    '|---|---|',
    '| src/a.ts | 66.7 |',
  ]);
  assert.deepEqual(weakReport([]), ['No file below 80 %.']);
});
