import type { MediaMessage } from './inbound-media.repo';

/** loadMany's answer: one id's preloaded message, refused exactly as InboundMedia.load would. */
export type LoadedMessages = (messageId: string) => MediaMessage;
