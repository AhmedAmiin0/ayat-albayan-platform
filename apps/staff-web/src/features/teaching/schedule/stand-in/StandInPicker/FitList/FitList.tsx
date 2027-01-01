import { QueryState, t } from '@ab/web-kit';
import { reasonText } from '@/features/teaching/schedule/stand-in/decisions';
import type { FitListProps } from './FitList.types';
import { FitRow } from './FitRow';
import { useFitList } from './use-fit-list';

export function FitList(props: FitListProps) {
  const { teachers, isEmpty, regularAway } = useFitList(props);
  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-semibold">{t.hr.standIn.web.picker.fits}</h3>
      {regularAway && <p className="text-sm text-ink-2">{regularAway}</p>}
      <QueryState
        query={teachers}
        rows={3}
        isEmpty={isEmpty}
        empty={<p className="text-sm text-ink-2">{t.hr.standIn.web.nobody}</p>}
      >
        {({ items }) => (
          <ul>
            {items.map((teacher) => (
              <FitRow
                key={teacher.id}
                teacher={teacher}
                reason={reasonText(teacher, props.row)}
                onPick={props.onPick}
              />
            ))}
          </ul>
        )}
      </QueryState>
    </section>
  );
}
