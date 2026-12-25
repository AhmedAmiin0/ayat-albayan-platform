import { LOGIC_FILES, mutationConfig } from '@ab/testing/stryker';

// These schemas hold rules, not only shapes.
const RULES = ['src/pricing/price-table/price-table.schemas.ts'];

export default mutationConfig({ mutate: [...LOGIC_FILES, ...RULES] });
