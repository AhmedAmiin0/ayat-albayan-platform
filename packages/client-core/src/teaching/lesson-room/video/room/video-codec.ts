import {
  VIDEO_MESSAGE_MAX_BYTES,
  VIDEO_OPEN_MAX_BYTES,
  videoMessage,
  type VideoMessage,
} from '@ab/shared/video';
import { topicCodec } from '../../room-topic';

const CARRIES_LINK: ReadonlySet<VideoMessage['t']> = new Set<VideoMessage['t']>(['open', 'sync']);

const codec = topicCodec<VideoMessage>({
  schema: videoMessage,
  limitOf: (msg) => (CARRIES_LINK.has(msg.t) ? VIDEO_OPEN_MAX_BYTES : VIDEO_MESSAGE_MAX_BYTES),
  max: VIDEO_OPEN_MAX_BYTES,
});

/** A message as bytes, or null when it is over its budget (nothing over it is ever sent). */
export const encodeVideo = codec.encode;

/** Bytes from the channel → a message, or null for anything malformed or oversized. */
export const decodeVideo = codec.decode;
