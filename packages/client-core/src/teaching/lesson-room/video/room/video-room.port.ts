import type { VideoMessage } from '@ab/shared/video';
import type {
  ChannelListener,
  ChannelPort,
  MushafPacket,
  MushafTransport,
} from '../../mushaf/room';

export type VideoListener = ChannelListener<VideoMessage>;

/** The same bytes level as the shared page's: LiveKit web, LiveKit native or a test fake. */
export type VideoTransport = MushafTransport;
export type VideoPacket = MushafPacket;

/**
 * The video's data channel. It keeps only its topic, drops invalid or oversized packets and
 * never throws; `from` comes from the transport (LiveKit identity and token role).
 */
export type VideoRoomPort = ChannelPort<VideoMessage>;
