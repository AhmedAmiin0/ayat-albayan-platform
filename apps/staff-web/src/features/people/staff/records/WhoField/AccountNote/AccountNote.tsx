import { t, WarnLine } from '@ab/web-kit';
import type { AccountNoteProps } from './AccountNote.types';

/** What an account brings to the file and who then sees it, or why none can be chosen here. */
export function AccountNote({ isNamed, isTie, lostNumber, needsRight }: AccountNoteProps) {
  const E = t.hr.file.edit;
  return (
    <>
      {isTie && <WarnLine message={E.tie} />}
      <div role="status" className="grid gap-1.5 text-sm text-ink-2 empty:hidden">
        {isNamed && <p>{lostNumber === undefined ? E.linked : E.linkedName}</p>}
        {lostNumber && <p className="text-ink">{lostNumber}</p>}
      </div>
      {needsRight && <p className="text-sm text-ink-2">{needsRight}</p>}
    </>
  );
}
