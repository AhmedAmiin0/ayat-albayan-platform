import { type } from '../../../../theme';

/** The period's label: body size, semibold, tabular digits. */
export const headStyle = (ink: string) => ({
  color: ink,
  fontFamily: type.ui[600],
  fontSize: type.size.body,
  lineHeight: type.lineHeight(type.size.body),
  fontVariant: ['tabular-nums' as const],
});

/** A long label on a narrow phone or with large text shrinks on its line instead of wrapping. */
export const MIN_LABEL_SCALE = 0.7;
