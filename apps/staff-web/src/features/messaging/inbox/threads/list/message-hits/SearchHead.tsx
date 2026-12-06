import { t } from '@ab/web-kit';
import type { MessageHitsState } from './use-message-hits';

export interface SearchHeadProps {
  hits: Pick<MessageHitsState, 'q' | 'shown'>;
}

/** Message text search needs at least 3 characters (docs/37). */
export function SearchHead({ hits }: SearchHeadProps) {
  return (
    hits.q !== '' &&
    !hits.shown && <p className="px-2.5 py-1 text-2xs text-ink-3">{t.inbox.messageSearch.hint}</p>
  );
}
