import type { RenewalPreview } from '@ab/shared';

export const isEmptyPreview = ({ rows }: RenewalPreview): boolean => rows.length === 0;
