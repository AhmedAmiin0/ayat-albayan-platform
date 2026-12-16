import { z } from 'zod';
import { ayahKey, markKind, pageNumber, wordKey } from './mushaf.schemas';

/** The LiveKit data topic of the shared page (reliable), beside the board's `board`. */
export const MUSHAF_TOPIC = 'mushaf';

/** A live message stays this small (docs/73 performance budget); only `sync` may be larger. */
export const MUSHAF_MESSAGE_MAX_BYTES = 200;

/** Keeps one `sync` packet well under LiveKit's reliable-message limit. */
export const MUSHAF_SYNC_MAX_BYTES = 12_000;

const markPair = z.tuple([wordKey, markKind]);

/**
 * Who may send what is decided by the receiver from the sender's LiveKit identity and token role
 * (mushaf-permissions), never from a field in the message, so no message names its sender.
 */
export const mushafMessage = z.discriminatedUnion('t', [
  z.strictObject({ t: z.literal('open'), on: z.boolean(), p: pageNumber }),
  z.strictObject({ t: z.literal('goto'), p: pageNumber }),
  z.strictObject({ t: z.literal('follow'), on: z.boolean() }),
  z.strictObject({ t: z.literal('mark'), w: wordKey, k: markKind }),
  z.strictObject({ t: z.literal('unmark'), w: wordKey }),
  z.strictObject({ t: z.literal('shade'), a: ayahKey, on: z.boolean() }),
  z.strictObject({ t: z.literal('point'), w: wordKey.nullable() }),
  z.strictObject({ t: z.literal('perm'), student: z.boolean() }),
  z.strictObject({ t: z.literal('sync-request') }),
  z.strictObject({
    t: z.literal('sync'),
    first: z.boolean(),
    on: z.boolean(),
    p: pageNumber,
    f: z.boolean(),
    st: z.boolean(),
    m: z.array(markPair),
    sh: z.array(ayahKey),
  }),
]);
export type MushafMessage = z.infer<typeof mushafMessage>;
export type MushafMessageType = MushafMessage['t'];
export type MushafMessageOf<T extends MushafMessageType> = Extract<MushafMessage, { t: T }>;
