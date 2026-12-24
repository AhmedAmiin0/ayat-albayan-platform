import { IconButton, IconLine, useTheme } from '@ab/mobile-kit';
import type { DayStyleToggleProps } from './DayStyleToggle.types';
import { useDayStyleToggle } from './use-day-style-toggle';

/** The day's detailed / compact switch in the header, a 44pt toggle. */
export function DayStyleToggle(props: DayStyleToggleProps) {
  const { color } = useTheme();
  const toggle = useDayStyleToggle(props);
  return (
    <IconButton
      testID="day-style-toggle"
      label={toggle.label}
      selected={toggle.compact}
      variant={toggle.compact ? 'filled' : 'ghost'}
      onPress={toggle.flip}
    >
      <IconLine d={toggle.glyph} color={toggle.compact ? color.onLapis : color.lapis} />
    </IconButton>
  );
}
