import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { testsBeside } from '../tests-beside';

function workspace(files: Readonly<Record<string, string>>): string {
  const root = mkdtempSync(join(tmpdir(), 'beside-'));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(join(root, dirname(file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

const root = workspace({
  'src/pay/pay.rules.ts': '',
  'src/pay/pay.rules.test.ts': '',
  'src/pay/pay.service.test.ts': '',
  'src/pay/tests/pay.rules.late.test.ts': '',
  'src/marks/marks.service.ts': '',
  'src/marks/tests/marks.save.http.test.ts': "import { MarksModule } from '@/marks';",
  'src/marks/tests/marks.rules.test.ts': '',
  'src/rows/tests/plan.test.ts': '',
  'src/rows/row/read-row.ts': '',
  'src/rows/rows.schemas.ts': '',
});

describe('testsBeside', () => {
  it('names the tests next to a file that carry its name', () => {
    expect(testsBeside(['src/pay/*.rules.ts'], root)).toEqual([
      'src/pay/pay.rules.test.ts',
      'src/pay/tests/pay.rules.late.test.ts',
    ]);
  });

  it('without such a test, all next to it, however they import it', () => {
    expect(testsBeside(['src/marks/*.service.ts'], root)).toEqual([
      'src/marks/tests/marks.rules.test.ts',
      'src/marks/tests/marks.save.http.test.ts',
    ]);
  });

  it('without a test next to it, those of the closest folder above that has some', () => {
    expect(testsBeside(['src/rows/row/*.ts'], root)).toEqual(['src/rows/tests/plan.test.ts']);
  });

  it('a file left out brings no tests, unless a later pattern takes it in again', () => {
    expect(testsBeside(['src/pay/*.rules.ts', '!src/pay/**'], root)).toEqual([]);
    const again = ['src/rows/*.ts', '!src/**/*.schemas.ts', 'src/rows/rows.schemas.ts'];
    expect(testsBeside(again, root)).toEqual(['src/rows/tests/plan.test.ts']);
  });
});
