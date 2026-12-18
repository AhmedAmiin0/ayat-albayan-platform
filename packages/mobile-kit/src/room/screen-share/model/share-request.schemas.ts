import { z } from 'zod';

/** The web room's request topic (web-kit classroom/share), so a phone and a browser understand each other. */
export const SHARE_REQUEST_TOPIC = 'share-request';

/** The longest request on the wire: a deny naming a LiveKit identity. */
export const SHARE_REQUEST_MAX_BYTES = 200;

export const askKind = z.enum(['screen', 'draw', 'open']);

/** An older web client sends a request without a kind: a screen request. */
const kindOrScreen = askKind.default('screen');

export const shareRequestMessage = z.discriminatedUnion('t', [
  z.object({ t: z.literal('request'), what: kindOrScreen }),
  z.object({ t: z.literal('deny'), who: z.string().min(1).max(80), what: kindOrScreen }),
]);
export type ShareRequestMessage = z.infer<typeof shareRequestMessage>;
