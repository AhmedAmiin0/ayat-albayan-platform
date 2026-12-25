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
  'src/pay/pay.service.rules.test.ts': "import { pay } from './pay.rules';",
  'src/fee/fee.plan.ts': '',
  'src/fee/fee.service.test.ts': "import { fee } from './fee.plan';",
  'src/fee/other.test.ts': "import { other } from './other';",
  'src/mask/mask.ts': '',
  'src/mask/index.ts': '',
  'src/mask/tests/mask.test.ts': "import { mask } from '..';",
  'src/other/other.test.ts': "import { pay } from '../pay/pay.rules';",
});

describe('testsBeside', () => {
  it('names the tests next to a file that carry its name', () => {
    const found = testsBeside(['src/pay/*.rules.ts', 'src/mask/*.ts', '!src/**/index.ts'], root);
    expect(found).toEqual([
      'src/mask/tests/mask.test.ts',
      'src/pay/pay.rules.test.ts',
      'src/pay/tests/pay.rules.late.test.ts',
    ]);
  });

  it('without such a test, those next to it that import it', () => {
    expect(testsBeside(['src/fee/*.plan.ts'], root)).toEqual(['src/fee/fee.service.test.ts']);
  });

  it('a file left out brings no tests', () => {
    expect(testsBeside(['src/pay/*.rules.ts', '!src/pay/**'], root)).toEqual([]);
  });
});
