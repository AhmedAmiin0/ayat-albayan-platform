import { View } from 'react-native';
import { t, type, useTheme, AppText } from '@ab/mobile-kit';
import { dayLabel } from '@/calendar/lib/week';

/** A quiet day (no lessons, not today) reads lighter. */
export function AgendaDayHeader({ date, today, quiet }: {
  date: string;
  today: boolean;
  quiet: boolean;
}) {
  const { color } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
      <AppText
        accessibilityRole="header"
        style={{
          fontFamily: type.ui[quiet ? 500 : 700],
          fontSize: type.size.sm,
          lineHeight: type.lineHeight(type.size.sm),
          color: quiet ? color.ink3 : color.ink,
        }}
      >
        {dayLabel(date)}
      </AppText>
      {today ? (
        <AppText style={{ fontFamily: type.ui[500], fontSize: type.size['2xs'], lineHeight: 20, color: color.ink2 }}>
          {t.schedule.today}
        </AppText>
      ) : null}
    </View>
  );
}
