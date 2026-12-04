import { View } from 'react-native';
import { MakeupAction } from '@/booking/makeup/MakeupAction';
import { t, ErrorLine } from '@ab/mobile-kit';
import { FeedbackRequestButton } from '@/feedback';
import { CancelLesson } from '@/today/components/CancelLesson';
import { ButtonRow } from '@/core/ui/actions';
import type { LessonRowActionsProps } from './LessonRowActions.types';
import { RowButton } from './RowButton';
import { RowCorrection } from './RowCorrection';
import { useLessonRowActions } from './use-lesson-row-actions';

/** docs/07 §6: each action shows only when the API offered it and the state machine allows it. */
export function LessonRowActions(props: LessonRowActionsProps) {
  const { lesson, action, onReschedule, onLeave } = props;
  const s = useLessonRowActions(props);
  const row = { who: s.who, busy: s.busy };
  if (s.cancelForm) {
    return (
      <CancelLesson
        lesson={lesson}
        onSubmit={(cancel) => action.cancel(lesson.id, cancel)}
        onClose={s.closeCancel}
      />
    );
  }
  return (
    <View style={{ gap: 8 }}>
      {s.confirmable ? (
        <RowButton {...row} label={t.today.confirm} variant={s.variant}
          onPress={() => action.confirm(lesson.id)} />
      ) : null}
      <ButtonRow>
        {s.editTime ? (
          <RowButton {...row} label={t.editTime.action} variant="secondary"
            onPress={() => s.editTime?.(lesson)} />
        ) : null}
        {s.canReschedule ? (
          <RowButton {...row} label={t.lessons.rescheduleSubmit} variant="secondary"
            onPress={() => onReschedule(lesson)} />
        ) : null}
        {s.canCancel ? (
          <RowButton {...row} label={t.today.cancel} variant="danger" onPress={s.startCancel} />
        ) : null}
      </ButtonRow>
      <RowCorrection lesson={lesson} action={action} busy={s.busy} />
      <MakeupAction lesson={lesson} onLeave={onLeave} />
      <FeedbackRequestButton lesson={lesson} />
      {s.error ? <ErrorLine message={s.error} /> : null}
    </View>
  );
}
