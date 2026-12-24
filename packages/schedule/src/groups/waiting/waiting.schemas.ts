import { z } from 'zod';

/** `offered`: the family has the place until a named hour. `asked`: the office is asked first. */
export const TURN_KINDS = ['offered', 'asked'] as const;
export const turnKindSchema = z.enum(TURN_KINDS);
export type TurnKind = z.infer<typeof turnKindSchema>;
