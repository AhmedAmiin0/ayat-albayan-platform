import { Button, ButtonRow, FormAlert, MoveReason, t } from '@ab/web-kit';
import { ByDayPicker } from '@/features/teaching/booking';
import { ConflictNotice } from '@/features/teaching/schedule/reschedule/ConflictNotice';
import { ScopeRadios } from '@/features/teaching/schedule/reschedule/ScopeRadios';
import { SlotPicker } from '@/features/teaching/schedule/reschedule/SlotPicker';
import { PickedLine } from './PickedLine';
import type { RescheduleFormProps } from './RescheduleForm.types';
import { useRescheduleForm } from './use-reschedule-form';

export function RescheduleForm(props: RescheduleFormProps) {
  const { lesson, onBack } = props;
  const s = useRescheduleForm(props);

  return (
    <section aria-label={t.lessons.rescheduleTitle} className="grid gap-4">
      <h3 className="font-display text-h4 font-bold">{t.lessons.rescheduleTitle}</h3>
      <ScopeRadios
        value={s.scope}
        onChange={s.setScope}
        ruleAllowed={s.ruleAllowed}
        label={t.lessons.scopeLabelMove}
      />
      <div className="grid gap-1.5">
        <p className="text-xs font-semibold text-ink-2">{t.lessons.newTime}</p>
        <SlotPicker {...s.slot} />
      </div>
      <PickedLine when={s.pickedLine} />
      {s.days && <ByDayPicker fixed={s.days.fixed} value={s.days.value} onChange={s.setByday} />}
      {s.scope === 'one' && <MoveReason value={s.reason} onChange={s.setReason} />}
      {s.conflicts ? (
        <ConflictNotice
          conflicts={s.conflicts}
          teacherTz={lesson.teacher.tz}
          busy={s.busy}
          onChangeSlot={s.onChangeSlot}
          onOverride={s.onOverride}
        />
      ) : (
        s.error && <FormAlert>{s.error}</FormAlert>
      )}
      <ButtonRow>
        {!s.conflicts && (
          <Button type="button" disabled={!s.canSubmit} onClick={s.onSubmit}>
            {t.lessons.rescheduleSubmit}
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={onBack}>
          {t.lessons.back}
        </Button>
      </ButtonRow>
    </section>
  );
}
