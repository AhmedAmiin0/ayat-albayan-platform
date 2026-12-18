import {
  VIDEO_MESSAGE_MAX_BYTES,
  VIDEO_OPEN_MAX_BYTES,
  VIDEO_TOPIC,
  videoMessage,
} from '@ab/shared/video';
import { channelCodec } from '../../mushaf/room';

export const VIDEO_CODEC = channelCodec({
  topic: VIDEO_TOPIC,
  schema: videoMessage,
  max: VIDEO_MESSAGE_MAX_BYTES,
  syncMax: VIDEO_OPEN_MAX_BYTES,
  large: ['open', 'sync'],
});

/** A message as bytes, or null when it is over its budget (nothing over it is ever sent). */
export const encodeVideo = VIDEO_CODEC.encode;

/** Bytes from the channel → a message, or null for anything malformed or oversized. */
export const decodeVideo = VIDEO_CODEC.decode;
