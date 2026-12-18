import {
  MUSHAF_MESSAGE_MAX_BYTES,
  MUSHAF_SYNC_MAX_BYTES,
  mushafMessage,
  type MushafMessage,
} from '@ab/shared/mushaf';
import { topicCodec } from '../../room-topic';

const codec = topicCodec<MushafMessage>({
  schema: mushafMessage,
  limitOf: (msg) => (msg.t === 'sync' ? MUSHAF_SYNC_MAX_BYTES : MUSHAF_MESSAGE_MAX_BYTES),
  max: MUSHAF_SYNC_MAX_BYTES,
});

/** A message as bytes, or null when it is over its budget (nothing over it is ever sent). */
export const encodeMushaf = codec.encode;

/** Bytes from the channel → a message, or null for anything malformed or oversized. */
export const decodeMushaf = codec.decode;
