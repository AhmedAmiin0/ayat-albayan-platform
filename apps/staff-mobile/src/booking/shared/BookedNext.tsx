import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { useTabOpen } from '@/core/auth/use-tab-open';
import { t, Button } from '@ab/mobile-kit';
import { viewerToday } from '@/calendar';
import { useViewerTz } from '@/core/lib/clock';

interface BookedNextProps {
  /** The earliest lesson booked, if any. */
  firstStartsAt: string | null;
  onDone: () => void;
  next?: Href | null | undefined;
  makeup?: boolean | undefined;
}

/** The way on: a makeup's schedule, a package's subscription, or back to the conversation. */
export function BookedNext({ firstStartsAt, onDone, next, makeup }: BookedNextProps) {
  const viewerZone = useViewerTz();
  const toSchedule = useTabOpen('schedule');
  // The schedule's `date` is a viewer day (docs/34): it pages by the viewer's days.
  const openSchedule = (startsAt: string) =>
    router.replace({
      pathname: '/schedule',
      params: { date: viewerToday(new Date(startsAt), viewerZone) },
    });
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
