import {
  MUSHAF_MESSAGE_MAX_BYTES,
  MUSHAF_SYNC_MAX_BYTES,
  MUSHAF_TOPIC,
  mushafMessage,
} from '@ab/shared/mushaf';
import { channelCodec } from './channel-codec';

export const MUSHAF_CODEC = channelCodec({
  topic: MUSHAF_TOPIC,
  schema: mushafMessage,
  max: MUSHAF_MESSAGE_MAX_BYTES,
  syncMax: MUSHAF_SYNC_MAX_BYTES,
});

/** A message as bytes, or null when it is over its budget (nothing over it is ever sent). */
export const encodeMushaf = MUSHAF_CODEC.encode;

/** Bytes from the channel → a message, or null for anything malformed or oversized. */
export const decodeMushaf = MUSHAF_CODEC.decode;
