import { z } from 'zod';
import { markKind } from '../../reports';
import {
  BAND_OFF_PAGE,
  bandColor,
  bandHeight,
  bandWidth,
  fitsPage,
  pageUnit,
} from './band.schemas';
import { bookPageSchema, bookVersionSchema } from './books.schemas';
import { verseHalf, verseNumber, wordIndex } from './word.schemas';

/** The LiveKit data topic of a shared book page (reliable), beside `mushaf` and `board`. */
export const BOOK_TOPIC = 'book';

/** A live message stays this small (docs/74); only `sync` may be larger. */
export const BOOK_MESSAGE_MAX_BYTES = 200;
export const BOOK_SYNC_MAX_BYTES = 12_000;
export const BOOK_NOTE_MAX = 80;

const markId = z.uuid();
const syncMark = z.tuple([markId, bookPageSchema, pageUnit, pageUnit, markKind]);
const syncBand = z
  .tuple([markId, bookPageSchema, pageUnit, pageUnit, bandWidth, bandHeight, bandColor])
  .refine(([, , x, y, w, h]) => fitsPage({ x, y, w, h }), BAND_OFF_PAGE);
const syncWord = z.tuple([
  markId,
  bookPageSchema,
  verseNumber,
  verseHalf,
  wordIndex,
  wordIndex.nullable(),
  markKind,
]);

/**
 * Set on `open` and `sync` only for a typed book (docs/74 Phase 2). Clients from before it parse
 * these messages strictly, so they drop a typed book's open and sync instead of asking for PDF
 * pages it does not have; a PDF book's messages stay exactly as they were.
 */
const typedKind = z.literal('text').optional();

/** A highlighter band: its top-left corner and size in page units (docs/78 Part 1). */
const hl = z
  .strictObject({
    t: z.literal('hl'),
    id: markId,
    p: bookPageSchema,
    x: pageUnit,
    y: pageUnit,
    w: bandWidth,
    h: bandHeight,
    c: bandColor,
  })
  .refine(fitsPage, BAND_OFF_PAGE);

/**
 * Who may send what is decided by the receiver from the sender's LiveKit identity and token role
 * (as docs/73's mushaf messages), never from a field in the message.
 */
export const bookMessage = z.discriminatedUnion('t', [
  z.strictObject({
    t: z.literal('open'),
    b: z.uuid(),
    v: bookVersionSchema,
    p: bookPageSchema,
    k: typedKind,
  }),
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
  /** A word of a typed book, optionally one of its letters; `unmark` removes it. */
  z.strictObject({
    t: z.literal('wmark'),
    id: markId,
    p: bookPageSchema,
    n: verseNumber,
    h: verseHalf,
    w: wordIndex,
    l: wordIndex.optional(),
    k: markKind,
  }),
  hl,
  z.strictObject({ t: z.literal('unhl'), id: markId }),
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
    // A sender from before the highlighter sends no bands.
    hb: z.array(syncBand).default([]),
    k: typedKind,
    // Sent only when a typed book has word marks, so an old client's strict parse still takes
    // every PDF book's sync.
    wm: z.array(syncWord).optional(),
  }),
]);
export type BookMessage = z.infer<typeof bookMessage>;
export type BookMessageType = BookMessage['t'];
export type BookMessageOf<T extends BookMessageType> = Extract<BookMessage, { t: T }>;
