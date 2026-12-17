import { View } from 'react-native';
import { Button, ErrorLine, Note, Notice, space, t, useTheme } from '@ab/mobile-kit';
import { RequestLine } from '@/lessons/options/RequestLine';
import type { RescheduleBodyProps } from './RescheduleBody.types';

/** A waiting request offers its withdraw; otherwise the way to ask, never both. */
export function RescheduleBody({
  lesson,
  student,
  now,
  view,
  error,
  onAsk,
  onWithdraw,
}: RescheduleBodyProps) {
  const { color } = useTheme();
  const { state, clock, said, busy } = view;
  return (
    <View style={{ gap: space[2] }}>
      {said ? <Notice message={said} /> : null}
      {error ? <ErrorLine message={error} /> : null}
      {state.kind === 'pending' ? (
        <>
          <RequestLine
            lesson={lesson}
            clock={clock}
            ink={color.ink}
            now={now}
            student={student.name}
          />
          <Note>{t.portal.lessonScreen.pendingHint}</Note>
          <Button
            variant="secondary"
            label={t.portal.actions.withdraw}
            onPress={onWithdraw}
            disabled={busy}
          />
        </>
      ) : null}
      {state.kind === 'open' ? (
        <>
          <Note>{t.portal.lessonScreen.rescheduleHint}</Note>
          <Button
            variant="secondary"
            label={t.portal.actions.request}
            onPress={onAsk}
            disabled={busy}
          />
        </>
      ) : null}
    </View>
  );
}
