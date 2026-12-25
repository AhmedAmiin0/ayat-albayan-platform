import { id } from '@ab/core';
import { z } from 'zod';
import { badRequest } from '@/common/http/errors';
import type { StaffKeyset } from '@/modules/people/staff/records/store';

const ID_LENGTH = 36;

/** The id first, so the name may hold anything. */
const keysetSchema = z
  .string()
  .transform((text) => Buffer.from(text, 'base64url').toString('utf8'))
  .transform((text) => ({ id: text.slice(0, ID_LENGTH), name_key: text.slice(ID_LENGTH) }))
  .pipe(z.object({ id: id(), name_key: z.string() }));

/** Opaque to the client: base64url of the last row's id and folded name. */
export const cursorOf = (keyset: StaffKeyset): string =>
  Buffer.from(`${keyset.id}${keyset.name_key}`).toString('base64url');

/** 400 invalid_cursor for anything this API did not write. */
export function parseCursor(text: string): StaffKeyset {
  const parsed = keysetSchema.safeParse(text);
  if (!parsed.success) throw badRequest('invalid_cursor');
  return parsed.data;
}
