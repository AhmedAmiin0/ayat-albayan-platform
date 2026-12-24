import { QueryState, t } from '@ab/web-kit';
import { reasonText } from '@/features/teaching/schedule/stand-in/decisions';
import type { FitListProps } from './FitList.types';
import { FitRow } from './FitRow';
import { useFitList } from './use-fit-list';

export function FitList(props: FitListProps) {
  const { teachers, isEmpty } = useFitList(props);
  const W = t.hr.standIn.web;
  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-semibold">{W.picker.fits}</h3>
      <QueryState
        query={teachers}
        rows={3}
        isEmpty={isEmpty}
        empty={<p className="text-sm text-ink-2">{W.nobody}</p>}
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
