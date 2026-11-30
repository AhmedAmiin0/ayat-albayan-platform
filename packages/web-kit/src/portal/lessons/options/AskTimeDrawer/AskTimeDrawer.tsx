import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { ButtonRow } from '@ab/web-kit/components/ui/layout/button-row';
import { Drawer } from '@ab/web-kit/components/ui/overlay/Drawer';
import { MoveReason } from '@ab/web-kit/schedule/MoveReason';
import { WeekSlotsFrame } from '@ab/web-kit/schedule/WeekSlotsFrame';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LessonWhen } from '@ab/web-kit/portal/lessons/LessonWhen';
import type { AskTimeDrawerProps } from './AskTimeDrawer.types';
import { A, sublineOf } from './ask-time-drawer.helpers';
import { useAskTimeDrawer } from './use-ask-time-drawer';

/** The lesson keeps its time until the request is answered. */
export function AskTimeDrawer({
  lesson,
  student,
  busy,
  error,
  onClose,
  onSend,
}: AskTimeDrawerProps) {
  const ask = useAskTimeDrawer({ lesson, student, busy, onSend });
  return (
    <Drawer title={A.request} onClose={onClose}>
      <div className="grid gap-4 p-4">
        <div className="grid gap-1">
          <p className="font-semibold">{sublineOf(lesson, student)}</p>
          <LessonWhen startsAt={lesson.starts_at} tz={student.tz} />
        </div>
        <WeekSlotsFrame
          week={ask.week}
          first={ask.first}
          onWeek={ask.setWeek}
          studentTz={student.tz}
          read={ask.read}
          grid={ask.grid}
        />
        <MoveReason
          value={ask.note}
          onChange={ask.setNote}
          label={A.noteLabel}
          hint={A.staysNote}
        />
        {error && <FormAlert>{error}</FormAlert>}
        <ButtonRow>
          <Button type="button" disabled={ask.sendOff} onClick={ask.send}>
            {A.send}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
        </ButtonRow>
      </div>
    </Drawer>
  );
}
