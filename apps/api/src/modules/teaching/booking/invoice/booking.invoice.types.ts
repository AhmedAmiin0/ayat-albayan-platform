import type { InboundMedia } from '@/modules/messaging/whatsapp';

/** InboundMedia.loadMany's getter, named where booking passes it around. */
export type ChatMessages = Awaited<ReturnType<InboundMedia['loadMany']>>;
