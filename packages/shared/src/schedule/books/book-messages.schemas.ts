import { z } from 'zod';
import { markKind } from '../../reports';
import { bookPageSchema, bookVersionSchema } from './books.schemas';

/** The LiveKit data topic of a shared book page (reliable), beside `mushaf` and `board`. */
export const BOOK_TOPIC = 'book';

/** A live message stays this small (docs/74); only `sync` may be larger. */
export const BOOK_MESSAGE_MAX_BYTES = 200;
export const BOOK_SYNC_MAX_BYTES = 12_000;
export const BOOK_NOTE_MAX = 80;

/** A spot on the page image, 0–1 from its left and top edges, so it lands alike on any screen. */
export const pageUnit = z.number().min(0).max(1);

const markId = z.uuid();
const syncMark = z.tuple([markId, bookPageSchema, pageUnit, pageUnit, markKind]);

/**
 * Who may send what is decided by the receiver from the sender's LiveKit identity and token role
 * (as docs/73's mushaf messages), never from a field in the message.
 */
export const bookMessage = z.discriminatedUnion('t', [
  z.strictObject({ t: z.literal('open'), b: z.uuid(), v: bookVersionSchema, p: bookPageSchema }),
  z.strictObject({ t: z.literal('close') }),
  z.strictObject({ t: z.literal('goto'), p: bookPageSchema }),
  z.strictObject({
    t: z.literal('mark'),
    id: markId,
    p: bookPageSchema,
    x: pageUnit,
    y: pageUnit,
    k: markKind,
  }),
  z.strictObject({ t: z.literal('unmark'), id: markId }),
  z.strictObject({ t: z.literal('point'), p: bookPageSchema, x: pageUnit, y: pageUnit }),
  z.strictObject({ t: z.literal('perm'), student: z.boolean() }),
  z.strictObject({ t: z.literal('sync-request') }),
  z.strictObject({
    t: z.literal('sync'),
    first: z.boolean(),
    b: z.uuid().nullable(),
    v: bookVersionSchema.nullable(),
    p: bookPageSchema,
    st: z.boolean(),
    m: z.array(syncMark),
  }),
]);
export type BookMessage = z.infer<typeof bookMessage>;
export type BookMessageType = BookMessage['t'];
export type BookMessageOf<T extends BookMessageType> = Extract<BookMessage, { t: T }>;
