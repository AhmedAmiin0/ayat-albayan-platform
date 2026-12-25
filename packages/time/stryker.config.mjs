import { mutationConfig } from '@ab/testing/stryker';

export default mutationConfig({ vitest: { configFile: 'vitest.mutation.config.mts' } });
