import { instant } from '@ab/core';
import { z } from 'zod';
import { badRequest } from '@/common/http/errors';

/**
 * The opaque page cursor: base64url of the last row's time and chat id. The chat id, not the
 * phone, so a teacher's cursor names no number; the API reads the phone back for the keyset.
 */
const SEP = '|';
const cursorSchema = z.tuple([instant, z.uuid()]);

interface Cursor {
  at: string;
  id: string;
}

export const cursorOf = ({ at, id }: Cursor): string =>
  Buffer.from(`${at}${SEP}${id}`).toString('base64url');

/** 400 invalid_cursor for anything this API did not write. */
export function parseCursor(text: string): Cursor {
  const parts = Buffer.from(text, 'base64url').toString('utf8').split(SEP);
  const parsed = cursorSchema.safeParse(parts);
  if (!parsed.success) throw badRequest('invalid_cursor');
  const [at, id] = parsed.data;
  return { at, id };
}
