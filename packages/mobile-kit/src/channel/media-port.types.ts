import type { ChannelFileFields } from '@ab/client-core';

/**
 * The screen's own rule (its types and size caps differ: chat, lesson materials), which throws its
 * refusal. A picker that knows the size asks it before the bytes are read into memory.
 */
export type ChannelFileCheck = (file: ChannelFileFields) => void;
