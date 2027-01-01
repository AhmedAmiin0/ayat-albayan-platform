import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookPagerProps } from './BookPager.types';

/** The page's place in the book; previous and next for the teacher (PDF and typed books). */
export function BookPager(props: BookPagerProps) {
  return (
    <div className="flex items-center justify-center gap-2">
      {props.turns && (
        <IconButton
          label={t.bookRoom.prev}
          data-testid="book-prev"
          disabled={props.atFirst}
          className="border border-rule-strong"
          onClick={props.prev}
        >
          <Icon name="chevron-right" />
        </IconButton>
      )}
      <p data-testid="book-where" aria-live="polite" className="text-sm text-ink-2">
        {props.where}
      </p>
      {props.turns && (
        <IconButton
          label={t.bookRoom.next}
          data-testid="book-next"
          disabled={props.atLast}
          className="border border-rule-strong"
          onClick={props.next}
        >
          <Icon name="chevron-left" />
        </IconButton>
      )}
    </div>
  );
}
