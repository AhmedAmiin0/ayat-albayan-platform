import { instant } from '@ab/core';
import { z } from 'zod';
import { badRequest } from '@/common/http/errors';

const SEP = '|';
const NEVER_CONTACTED = '';

/** The keyset of the last row: its last contact time ('' for never) and its contact id. */
const keysetSchema = z
  .string()
  .transform((text) => Buffer.from(text, 'base64url').toString('utf8').split(SEP))
  .pipe(
    z.tuple([
      z.union([instant, z.literal(NEVER_CONTACTED)]).transform((at) => at || null),
      z.uuid(),
    ]),
  );

interface Keyset {
  at: string | null;
  id: string;
}

/** Opaque to the client: base64url of the keyset. */
export const cursorOf = ({ at, id }: Keyset): string =>
  Buffer.from([at ?? NEVER_CONTACTED, id].join(SEP)).toString('base64url');

/** 400 invalid_cursor for anything this API did not write. */
export function parseCursor(text: string): Keyset {
  const parsed = keysetSchema.safeParse(text);
  if (!parsed.success) throw badRequest('invalid_cursor');
  const [at, id] = parsed.data;
  return { at, id };
}
