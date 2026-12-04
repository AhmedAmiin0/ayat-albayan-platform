import { baseMime, isGifMessage, isPdfMime, isPlayableMime, type MessageView } from '@ab/shared';
import type { FileKind } from './MessageFile.types';

const isVoice = (m: MessageView): boolean =>
  isPlayableMime(m.media_mime) && baseMime(m.media_mime).startsWith('audio/');

/** A GIF plays inline, muted and looping, before any other video. */
const checks: readonly (readonly [FileKind, (m: MessageView) => boolean])[] = [
  ['gif', isGifMessage],
  ['voice', isVoice],
  ['video', (m) => isPlayableMime(m.media_mime)],
  ['pdf', (m) => isPdfMime(m.media_mime)],
];

export const fileKind = (m: MessageView): FileKind => checks.find(([, is]) => is(m))?.[0] ?? 'file';
