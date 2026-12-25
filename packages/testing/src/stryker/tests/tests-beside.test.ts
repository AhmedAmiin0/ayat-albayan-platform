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
  'src/pay/pay.rules.test.ts': "import { pay } from './pay.rules';",
  'src/pay/pay.service.test.ts': "import { Pay } from './pay.service';",
  'src/pay/tests/pay.rules.late.test.ts': "import { pay } from '../pay.rules';",
  'src/mask/mask.ts': '',
  'src/mask/index.ts': '',
  'src/mask/tests/mask.test.ts': "import { mask } from '..';",
  'src/other/other.test.ts': "import { pay } from '../pay/pay.rules';",
});

describe('testsBeside', () => {
  it('names the tests next to a file that import it, also through its folder', () => {
    const found = testsBeside(['src/pay/*.rules.ts', 'src/mask/*.ts', '!src/**/index.ts'], root);
    expect(found).toEqual([
      'src/mask/tests/mask.test.ts',
      'src/pay/pay.rules.test.ts',
      'src/pay/tests/pay.rules.late.test.ts',
    ]);
  });

  it('a file left out brings no tests', () => {
    expect(testsBeside(['src/pay/*.rules.ts', '!src/pay/**'], root)).toEqual([]);
  });
});
