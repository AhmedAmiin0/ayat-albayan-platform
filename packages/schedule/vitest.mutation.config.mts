import { testConfig } from '@ab/testing/vitest';
import { configDefaults } from 'vitest/config';

const base = testConfig();
const exclude = [...configDefaults.exclude, 'src/engine/conflicts/tests/spread.test.ts'];

export default { ...base, test: { ...base.test, exclude } };
