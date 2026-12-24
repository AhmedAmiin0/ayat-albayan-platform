import { IconButton, IconLine, useTheme } from '@ab/mobile-kit';
import type { DayStyleToggleProps } from './DayStyleToggle.types';
import { useDayStyleToggle } from './use-day-style-toggle';

/** Three short lines: the compact list; filled while it is on. */
const COMPACT_GLYPH = 'M4 6h16M4 12h16M4 18h16';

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
      <IconLine d={COMPACT_GLYPH} color={toggle.compact ? color.onLapis : color.lapis} />
    </IconButton>
  );
}
