import { MediaNote } from '@/inbox/messages/photo/MediaNote';
import { RetryLine } from '@/inbox/messages/photo/PhotoPreview/RetryLine';
import type { PhotoBlockedProps } from './PhotoBlocked.types';

/** A problem that ends here says so; any other failure offers a retry. */
export function PhotoBlocked({ note, onRetry }: PhotoBlockedProps) {
  if (note === null) return <RetryLine onPress={onRetry} />;
  return <MediaNote text={note} />;
}
