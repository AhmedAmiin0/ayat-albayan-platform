import { Button, ConfirmSwitchDialog, Icon, QueryState, t } from '@ab/web-kit';
import { TimeOffDialog } from '@/features/people/teachers/time-off/TimeOffDialog';
import { TimeOffRow } from './TimeOffRow';
import type { TimeOffListProps } from './TimeOffList.types';
import { useTimeOffList } from './use-time-off-list';

/**
 * docs/07 §8, R-TCH-02. A deleted time off reopens that window for booking, so the delete asks
 * first and a failure stays in the dialog.
 */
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
              <TimeOffRow key={off.id} off={off} clock={v.clock} onDelete={v.ask} />
            ))}
          </ul>
        )}
      </QueryState>
      <p className="mt-2 text-xs text-ink-3">{t.availability.timeOffTzHint}</p>
      {v.adding && <TimeOffDialog teacherId={props.teacherId} onClose={v.closeAdd} />}
      {v.confirmDelete && (
        <ConfirmSwitchDialog
          title={v.confirmDelete.title}
          description={t.availability.timeOffDeleteBody}
          yes={t.availability.timeOffDeleteYes}
          onYes={v.confirmDelete.onYes}
          onClose={v.cancel}
          pending={v.remove.isPending}
          failed={v.remove.isError}
        />
      )}
    </section>
  );
}
