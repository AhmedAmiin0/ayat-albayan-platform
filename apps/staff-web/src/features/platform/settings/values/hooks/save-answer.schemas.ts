import { z } from 'zod';

const strings = z.array(z.string());

/** The per-key PATCH answer `{saved, moved}`. */
export const saveOutcomeSchema = z.object({ saved: strings, moved: strings });
export type SaveOutcome = z.infer<typeof saveOutcomeSchema>;

/** The keys or fields the API skipped as invalid. */
export const invalidListSchema = z.object({ invalid: strings });

/** Nest's error body: one message or a list of them. */
export const messageBodySchema = z.object({
  message: z.union([z.string().refine((m) => m.trim() !== ''), strings.nonempty()]),
});

export const errorCodeSchema = z.object({ code: z.unknown() });

/** A 409 `conflict` body with the newer facts; `current` must be sent, even as null. */
export const conflictSchema = z.object({
  code: z.literal('conflict'),
  key: z.string(),
  current: z.unknown().refine((v) => v !== undefined),
  version: z.number(),
  updatedAt: z.string().nullable(),
  updatedByName: z.string().nullable(),
});
