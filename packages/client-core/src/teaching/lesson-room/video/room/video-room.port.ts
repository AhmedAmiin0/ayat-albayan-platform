import type { MushafPacket, MushafTransport, PresenceListener } from '../../mushaf/room';
import type { VideoMessage } from '@ab/shared/video';
import type { VideoSender } from '../model';

export type VideoListener = (msg: VideoMessage, from: VideoSender) => void;

/** The same bytes level as the shared page's: LiveKit web, LiveKit native or a test fake. */
export type VideoTransport = MushafTransport;
export type VideoPacket = MushafPacket;

/**
 * The video's data channel. It keeps only its topic, drops invalid or oversized packets and
 * never throws; `from` comes from the transport (LiveKit identity and token role).
 */
export interface VideoRoomPort {
  /** To everyone, or only to `to` (a sync answer to one late joiner). */
  send(msg: VideoMessage, to?: string[]): void;
  subscribe(listener: VideoListener): () => void;
  presence(listener: PresenceListener): () => void;
}
