import { router } from 'expo-router';
import { View } from 'react-native';
import { t, Button } from '@ab/mobile-kit';
import type { BookedNextProps } from './BookedNext.types';
import { useBookedNext } from './use-booked-next';

/** The way on: a makeup's schedule, a package's subscription, or back to the conversation. */
export function BookedNext({ firstStartsAt, onDone, next, makeup }: BookedNextProps) {
  const { toSchedule, openSchedule } = useBookedNext();
  if (next && !makeup) {
    return <Button label={t.inbox.subscription.make} onPress={() => router.replace(next)} />;
  }
  if (!makeup) return <Button label={t.inbox.subscription.backToChat} onPress={onDone} />;
  return (
    <View style={{ gap: 8 }}>
      {firstStartsAt && toSchedule ? (
        <Button label={t.booking.openSchedule} onPress={() => openSchedule(firstStartsAt)} />
      ) : null}
      <Button variant="secondary" label={t.common.close} onPress={onDone} />
    </View>
  );
}
