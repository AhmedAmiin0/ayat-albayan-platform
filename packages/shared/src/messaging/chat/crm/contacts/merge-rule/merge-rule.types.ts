import type { CrmSkipReason } from '../contracts';

export type CrmMergeRefusal = Extract<CrmSkipReason, 'two_guardians' | 'two_teachers'>;
