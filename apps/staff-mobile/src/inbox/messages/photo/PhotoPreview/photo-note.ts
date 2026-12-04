import type { MessageView } from '@ab/shared';
import { problemText } from '@/inbox/messages/photo/MediaNote';
import { mediaProblem } from '@/inbox/messages/photo/media-problem';

/** The line that ends a failed signing; null when there is none or a retry may still help. */
export const photoNote = (error: Error | null, kind: string): string | null =>
  error ? problemText(mediaProblem(error), kind) : null;

/** The viewer names the kind, then the caption when the photo has one. */
export const viewerLabel = (kind: string, body: MessageView['body']): string =>
  body ? `${kind} · ${body}` : kind;
