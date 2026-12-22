import { crmTagNameSchema } from '@ab/shared';

/** The server's tag name limit: a typed name never runs past what it keeps. */
export const TAG_NAME_MAX = crmTagNameSchema.maxLength ?? undefined;
