import { View } from 'react-native';
import { Button, space, t, WarnLine } from '@ab/mobile-kit';
import type { CourseOutsideHoursProps } from './CourseOutsideHours.types';
import { onlyOutsideHours } from './outside-hours';

/** The review's offer to keep times outside the teacher's hours, then its warning. */
export function CourseOutsideHours({ conflicts, outside }: CourseOutsideHoursProps) {
  const asking = outside?.on === false && onlyOutsideHours(conflicts);
  const shown = asking || outside?.on === true;
  if (!outside || !shown) return null;
  return (
    <View style={{ gap: space[2] }}>
      <WarnLine message={t.booking.outsideHours} />
      {asking ? (
        <Button variant="secondary" label={t.booking.bookOutsideHours} onPress={outside.allow} />
      ) : null}
    </View>
  );
}
