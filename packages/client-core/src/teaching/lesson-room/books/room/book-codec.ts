import { BOOK_MESSAGE_MAX_BYTES, BOOK_SYNC_MAX_BYTES, BOOK_TOPIC, bookMessage } from '@ab/shared';
import { channelCodec } from '../../mushaf';

export const BOOK_CODEC = channelCodec({
  topic: BOOK_TOPIC,
  schema: bookMessage,
  max: BOOK_MESSAGE_MAX_BYTES,
  syncMax: BOOK_SYNC_MAX_BYTES,
});

/** A message as bytes, or null when it is over its budget (nothing over it is ever sent). */
export const encodeBook = BOOK_CODEC.encode;

/** Bytes from the channel → a message, or null for anything malformed or oversized. */
export const decodeBook = BOOK_CODEC.decode;
