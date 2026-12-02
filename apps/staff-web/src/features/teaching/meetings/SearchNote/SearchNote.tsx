import { t } from '@ab/web-kit';

/** Loading while a search runs, and the empty line when it found no one. */
export function SearchNote({ searching, empty }: { searching: boolean; empty: boolean }) {
  return (
    <>
      {searching && <p className="text-xs text-ink-3">{t.common.loading}</p>}
      {empty && <p className="text-sm text-ink-2">{t.students.empty}</p>}
    </>
  );
}
