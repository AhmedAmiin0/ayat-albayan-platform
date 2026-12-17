import { THREAD_REF_RE } from '@ab/shared';
import { z } from 'zod';
import { httpError } from '@/common/http/errors';
import type { ThreadKeys } from '@/common/infra/crypto/thread-ref';
import type { RefInput } from './teacher-refs.types';

const paramsSchema = z.looseObject({ phone: z.string().optional() }).catch({});
const bodySchema = z.looseObject({ targets: z.array(z.string()).optional() }).catch({});

interface KeyMaps {
  phone: (key: string) => string;
  target: (key: string) => string;
}

/** Every thread key of the request through its map; parts without one are left untouched. */
function mapKeys(input: RefInput, to: KeyMaps): RefInput {
  const params = paramsSchema.parse(input.params);
  const body = bodySchema.parse(input.body);
  const { phone } = params;
  const { targets } = body;
  return {
    params: phone === undefined ? input.params : { ...params, phone: to.phone(phone) },
    body: targets === undefined ? input.body : { ...body, targets: targets.map(to.target) },
  };
}

const notYours = (): never => {
  throw httpError(403, 'not_your_thread');
};

const invalidPhone = (): never => {
  throw httpError(400, 'invalid_phone');
};

const ownRef =
  (keys: ThreadKeys) =>
  (key: string): string =>
    keys.phone(key) ?? notYours();

/**
 * A teacher names a chat only by its ref (docs/71 Part 2): each becomes the scope phone before
 * the route's pipes run. A raw phone or junk is 403 not_your_thread, and so is a `:phone` ref
 * outside the scope; a forward target ref outside it stays a ref, so the send path answers that
 * target alone (not_your_thread) as it always has.
 */
export const teacherInput = (input: RefInput, keys: ThreadKeys): RefInput =>
  mapKeys(input, {
    phone: ownRef(keys),
    target: (key) => keys.phone(key) ?? (THREAD_REF_RE.test(key) ? key : notYours()),
  });

const staffKey = (key: string): string => (THREAD_REF_RE.test(key) ? invalidPhone() : key);

/** Staff address chats by phone; a ref is not a phone (400 invalid_phone, as before refs). */
export const staffInput = (input: RefInput): RefInput =>
  mapKeys(input, { phone: staffKey, target: staffKey });
