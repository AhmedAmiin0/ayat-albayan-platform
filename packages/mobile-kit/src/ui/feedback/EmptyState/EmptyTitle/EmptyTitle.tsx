import { type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import type { EmptyTitleProps } from './EmptyTitle.types';

/** docs/07 §10: the empty state's Amiri title, also used by the invalid-link screen. */
export function EmptyTitle({ children }: EmptyTitleProps) {
  const { color } = useTheme();
  return (
    <AppText
      accessibilityRole="header"
      style={{
        fontFamily: type.display,
        fontSize: type.size.h3,
        lineHeight: type.lineHeight(type.size.h3, true),
        color: color.ink,
        textAlign: 'center',
      }}
    >
      {children}
    </AppText>
  );
}
