import { FormAlert } from '@ab/web-kit';
import type { SendLinesProps } from './SendLines.types';

/** The status line stays on the page while it is empty: a reader says only what changes in it. */
const look = (notice: string): string =>
  notice ? 'rounded-md bg-ok-soft px-3 py-2.5 text-sm text-ink' : 'sr-only';

export function SendLines({ notice, failed }: SendLinesProps) {
  return (
    <>
      <p role="status" data-testid="send-status" className={look(notice)}>
        {notice}
      </p>
      {failed && <FormAlert>{failed}</FormAlert>}
    </>
  );
}
