import type { ClientConfig } from 'agora-rtc-sdk-ng/esm';

/**
 * Everyone speaks, so everyone is a host: «Co-host authentication» then checks what each token
 * allows (docs/82 §2). Every browser we serve encodes VP8.
 */
export const AS_HOST: ClientConfig = { mode: 'live', codec: 'vp8', role: 'host' };
