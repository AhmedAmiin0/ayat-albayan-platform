import { Button, Icon, QueryState, t } from '@ab/web-kit';
import { TimeOffDialog } from '@/features/people/teachers/time-off/TimeOffDialog';
import { TimeOffDelete } from './TimeOffDelete';
import { TimeOffRow } from './TimeOffRow';
import type { TimeOffListProps } from './TimeOffList.types';
import { useTimeOffList } from './use-time-off-list';

/** docs/07 §8, R-TCH-02; with the leave part on, each entry leads to the lessons in it. */
export function TimeOffList(props: TimeOffListProps) {
  const v = useTimeOffList(props);
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-display text-h4 font-bold">{t.availability.timeOff}</h2>
        <Button variant="secondary" size="sm" onClick={v.openAdd}>
          <Icon name="plus" />
          {t.availability.timeOffAdd}
        </Button>
      </div>
      <QueryState
        query={v.list}
        rows={2}
        isEmpty={v.isEmpty}
        empty={
          <p className="border-b border-rule py-3 text-sm text-ink-3">
            {t.availability.timeOffEmpty}
          </p>
        }
      >
        {(rows) => (
          <ul>
            {rows.map((off) => (
              <TimeOffRow
                key={off.id}
                off={off}
                clock={v.clock}
                toDecide={v.toDecideIn(off.id)}
                onEdit={v.onEdit}
                onDelete={v.ask}
              />
            ))}
          </ul>
        )}
      </QueryState>
      <p className="mt-2 text-xs text-ink-3">{v.hint}</p>
      {v.hoursNote && <p className="mt-1 text-xs text-ink-3">{v.hoursNote}</p>}
      {v.form && <TimeOffDialog {...props} {...v.form} onClose={v.closeForm} />}
      {v.pending && <TimeOffDelete {...props} pending={v.pending} onClose={v.cancel} />}
    </section>
  );
}
