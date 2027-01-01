import { Button, FormAlert, Ltr, t } from '@ab/web-kit';
import { StudentSearch } from '@/features/people/students';
import { SearchResult } from '@/features/teaching/booking';
import type { StudentToAddProps } from './StudentToAdd.types';
import { useStudentToAdd } from './use-student-to-add';

export function StudentToAdd(props: StudentToAddProps) {
  const search = useStudentToAdd(props);
  return (
    <div
      ref={search.step}
      role="group"
      tabIndex={-1}
      aria-label={search.label}
      className="outline-none"
    >
      {props.student ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-semibold">{props.student.name}</span>
          {props.student.code && <Ltr className="text-xs text-ink-3">{props.student.code}</Ltr>}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={props.isHeld}
            onClick={search.clear}
          >
            {t.lessons.place.pickOther}
          </Button>
        </div>
      ) : (
        <section className="grid gap-2.5">
          <h4 className="text-sm font-semibold">{t.lessons.place.pick}</h4>
          <StudentSearch initial={search.term} onSearch={search.setTerm} live />
          {search.isLoading && <p className="text-xs text-ink-3">{t.common.loading}</p>}
          {search.isFailed && <FormAlert>{t.common.error}</FormAlert>}
          {search.isEmpty && <p className="text-sm text-ink-2">{t.common.notFound}</p>}
          <ul className="grid gap-1">
            {search.rows.map((row) => (
              <li key={row.id}>
                <SearchResult row={row} onOpen={() => search.pick(row)} />
              </li>
            ))}
            {search.onIt.map((row) => (
              <li key={row.id} className="text-sm text-ink-3">
                {`${row.name} · ${t.lessons.place.already}`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
