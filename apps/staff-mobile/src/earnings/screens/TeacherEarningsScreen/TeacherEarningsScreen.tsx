import { Button, BackButton, Screen, ScreenHeader } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { EarningsBody } from './EarningsBody';
import { PayingView } from './PayingView';
import { useTeacherEarningsScreen } from './use-teacher-earnings-screen';

/**
 * A teacher's earnings (admin: More > teachers > teacher): the balance, the sessions with ticks,
 * the payments, and the payment form for the ticked sessions (or everything outstanding).
 */
export function TeacherEarningsScreen() {
  const s = useTeacherEarningsScreen();
  if (s.paying && s.balance.data) {
    return <PayingView s={s} outstanding={s.balance.data.outstanding} />;
  }
  return (
    <Screen>
      <ScreenHeader title={s.title} leading={<BackButton onPress={s.goBack} />} />
      {s.done ? <Note>{s.done}</Note> : null}
      <EarningsBody s={s} />
      <Button label={s.payLabel} disabled={!s.payable} onPress={s.startPay} />
    </Screen>
  );
}
