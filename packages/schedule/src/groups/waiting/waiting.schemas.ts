import { z } from 'zod';

/** `offered`: the family has the place until a named hour. `asked`: the office is asked first. */
export const turnKindSchema = z.enum(['offered', 'asked']);
export type TurnKind = z.infer<typeof turnKindSchema>;
