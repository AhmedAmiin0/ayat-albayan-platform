import { type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import type { HeaderTitleProps } from './HeaderTitle.types';

/** The screen's one title, with its count after a dot. */
export function HeaderTitle({ title, count, titleRef }: HeaderTitleProps) {
  const { color } = useTheme();
  // Every screen and sheet at h4 (20pt), one header pattern, so the content starts higher.
  const titleSize = type.size.h4;
  return (
    <AppText
      ref={titleRef}
      accessibilityRole="header"
      // One line always, even where a title wraps in English: it shrinks to fit.
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
      style={{
        flexShrink: 1,
        // Takes the middle: a leading back hugs it, the trailing stays at the end.
        flexGrow: 1,
        fontFamily: type.display,
        fontSize: titleSize,
        lineHeight: type.lineHeight(titleSize, true),
        color: color.ink,
      }}
    >
      {title}
      {count === undefined ? null : (
        <AppText
          style={{
            fontFamily: type.ui[500],
            fontSize: type.size.sm,
            color: color.ink3,
            fontVariant: ['tabular-nums'],
          }}
        >
          {` · ${count}`}
        </AppText>
      )}
    </AppText>
  );
}
