import { Ltr, t } from '@ab/web-kit';
import { StudentSearch } from '@/features/people/students';
import type { StudentResultsProps } from './StudentResults.types';

export function StudentResults({ results, onSearch, onOpenStudent }: StudentResultsProps) {
  const items = results.data?.items;
  return (
    <section className="grid gap-2.5">
      <h3 className="text-sm font-semibold">{t.booking.pickStudents}</h3>
      <StudentSearch initial="" onSearch={onSearch} live />
      {results.isFetching && <p className="text-xs text-ink-3">{t.common.loading}</p>}
      {items?.length === 0 && <p className="text-sm text-ink-2">{t.students.empty}</p>}
      {items && items.length > 0 && (
        <ul className="grid gap-1">
          {items.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onOpenStudent(s.id)}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-2.5 text-start hover:bg-sunk"
              >
                <span className="font-semibold">{s.name}</span>
                {s.code && <Ltr className="text-xs text-ink-3">{s.code}</Ltr>}
                <span className="text-xs text-ink-3">{s.guardian_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
