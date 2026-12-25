import { mutationConfig } from '@ab/testing/stryker';

export default mutationConfig({ mutate: ['src/cancel-policy/cancel-policy.ts'] });
