import type { Conflict } from '@ab/schedule';
import { View } from 'react-native';
import { conflictLine, ConflictNotice } from '@/booking';
import { t, AppText, NuqtaGlyph, type, useTheme } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { CheckFailed } from './CheckFailed';

export interface CourseCheckNoticeProps {
  /** The check's state (useCourseCheck): pending, its clashes, or its refusal. */
  check: {
    isPending: boolean;
    error: unknown;
    data: { conflicts: Conflict[] } | undefined;
    refetch: () => unknown;
  };
  onChangeSlot: () => void;
}

/** R-SCH-04: the assistant has no override; a failed check offers a rerun so booking can go. */
export function CourseCheckNotice({ check, onChangeSlot }: CourseCheckNoticeProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const { color } = useTheme();
  const note = { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 };
  if (check.error) {
    return (
      <CheckFailed
        error={check.error}
        refetch={check.refetch}
        onChangeSlot={onChangeSlot}
        viewer={{ cycle, tz }}
      />
    );
  }
  if (check.isPending || !check.data)
    return <AppText style={note}>{t.booking.seriesChecking}</AppText>;
  const conflicts = Array.isArray(check.data.conflicts) ? check.data.conflicts : [];
  if (conflicts.length > 0)
    return (
      <ConflictNotice
        lines={conflicts.map((c) => conflictLine(c, cycle, tz))}
        onChangeSlot={onChangeSlot}
      />
    );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <NuqtaGlyph shape="fill" color={color.ok} size={10} />
      <AppText style={note}>{t.booking.seriesFree}</AppText>
    </View>
  );
}
