import { instant } from '@ab/core';
import { z } from 'zod';
import { badRequest } from '@/common/http/errors';

const SEP = '|';

const keysetSchema = z
  .string()
  .transform((text) => Buffer.from(text, 'base64url').toString('utf8').split(SEP))
  .pipe(z.tuple([instant, z.uuid()]));

/** Opaque to the client: base64url of the last row's created_at and id. */
export const broadcastCursorOf = (row: { created_at: string; id: string }): string =>
  Buffer.from([row.created_at, row.id].join(SEP)).toString('base64url');

/** 400 invalid_cursor for anything this API did not write. */
export function parseBroadcastCursor(text: string): { at: string; id: string } {
  const parsed = keysetSchema.safeParse(text);
  if (!parsed.success) throw badRequest('invalid_cursor');
  const [at, id] = parsed.data;
  return { at, id };
}
