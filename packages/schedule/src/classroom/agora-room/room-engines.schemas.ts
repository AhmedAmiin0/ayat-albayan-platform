import { z } from 'zod';

/**
 * Sent on every join by a client that can run more than LiveKit; absent = LiveKit only, so an
 * installed app or an old web page never gets an Agora answer (docs/81 §1).
 */
export const ROOM_ENGINES_HEADER = 'x-ab-engines';

/** The engines a client may name besides LiveKit, which every client runs. */
export const CLIENT_ENGINES = ['agora'] as const;
export const clientEngineSchema = z.enum(CLIENT_ENGINES);
export type ClientEngine = z.infer<typeof clientEngineSchema>;

/**
 * The header's value: names separated by commas. A name this server does not know is left out and
 * a missing or odd header is no engine: it must never refuse a join.
 */
export const roomEnginesHeaderSchema = z
  .string()
  .catch('')
  .transform((raw) => new Set(raw.split(',').map((name) => name.trim().toLowerCase())))
  .transform((names) => CLIENT_ENGINES.filter((engine) => names.has(engine)));
