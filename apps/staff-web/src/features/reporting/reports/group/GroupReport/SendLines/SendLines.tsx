import { FormAlert } from '@ab/web-kit';
import type { SendLinesProps } from './SendLines.types';
import { noticeClass } from './send-lines.helpers';

/** What became of the sends: whose report was received and who is left, and whose was refused. */
export function SendLines({ notice, failed }: SendLinesProps) {
  return (
    <>
      <p role="status" data-testid="send-status" className={noticeClass(notice)}>
        {notice}
      </p>
      {failed && <FormAlert>{failed}</FormAlert>}
    </>
  );
}
