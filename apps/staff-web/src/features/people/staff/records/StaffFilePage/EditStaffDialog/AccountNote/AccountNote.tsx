import { t, WarnLine } from '@ab/web-kit';
import type { AccountNoteProps } from './AccountNote.types';

/** What an account brings to the file and who then sees it, or why none can be chosen here. */
export function AccountNote({ isNamed, isTie, losesNumber, needsRight }: AccountNoteProps) {
  const E = t.hr.file.edit;
  return (
    <>
      <div role="status" className="grid gap-1.5 text-sm text-ink-2 empty:hidden">
        {isNamed && <p>{E.linked}</p>}
        {isTie && <p className="text-ink">{E.tie}</p>}
      </div>
      {losesNumber && <WarnLine message={E.numberLost} />}
      {needsRight !== null && <p className="text-sm text-ink-2">{needsRight}</p>}
    </>
  );
}
