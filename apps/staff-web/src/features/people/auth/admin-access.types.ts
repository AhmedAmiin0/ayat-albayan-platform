import type { Permission } from '@ab/catalog';

/** The key a page needs; of a list, any one opens it and the answer is cut by the others. */
export type PageRight = Permission | readonly Permission[];
