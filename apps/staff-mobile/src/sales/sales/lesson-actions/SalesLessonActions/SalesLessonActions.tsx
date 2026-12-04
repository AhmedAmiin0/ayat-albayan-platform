import { View } from 'react-native';
import { t, Button } from '@ab/mobile-kit';
import { ButtonRow } from '@/core/ui/actions';
import { SalesCancelLesson } from '@/sales/sales/lesson-actions/SalesCancelLesson';
import { SalesConfirmLesson } from '@/sales/sales/lesson-actions/SalesConfirmLesson';
import { SalesCorrectOutcome } from '@/sales/sales/lesson-actions/SalesCorrectOutcome';
import type { SalesLessonActionsProps } from './SalesLessonActions.types';
import { useSalesLessonActions } from './use-sales-lesson-actions';

const a = t.sales.lessonActions;

/** Never two filled buttons (docs/07 §6). */
export function SalesLessonActions(props: SalesLessonActionsProps) {
  const { lesson, onReschedule } = props;
  const { joinLive, reschedule, cancel, rights, setCancelling, confirmed, cancelOpen, rowShown } =
    useSalesLessonActions(props);
  return (
    <View style={{ gap: 8 }}>
      {confirmed ? (
        <SalesConfirmLesson lessonId={lesson.id} onConfirmed={confirmed} secondary={joinLive} />
      ) : null}
      {cancelOpen ? (
        <SalesCancelLesson
          lessonId={lesson.id}
          choices={rights.cancelBy}
          onClose={() => setCancelling(false)}
        />
      ) : null}
      {rowShown ? (
        <ButtonRow>
          {reschedule ? (
            <Button variant="secondary" label={a.reschedule} onPress={() => onReschedule(lesson)} />
          ) : null}
          {cancel ? (
            <Button variant="danger" label={a.cancel} onPress={() => setCancelling(true)} />
          ) : null}
        </ButtonRow>
      ) : null}
      {rights.correct.length > 0 ? (
        <SalesCorrectOutcome lessonId={lesson.id} targets={rights.correct} />
      ) : null}
    </View>
  );
}
