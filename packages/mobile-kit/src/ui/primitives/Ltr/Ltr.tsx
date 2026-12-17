import { AppText } from '../AppText';
import { ltr } from './ltr.helpers';
import type { LtrProps } from './Ltr.types';

/** docs/07 §14.4 LTR island: isolated, tabular digits, never wrapped. Style it like any Text. */
export function Ltr({ children, style, ...text }: LtrProps) {
  return (
    <AppText
      numberOfLines={1}
      {...text}
      style={[{ writingDirection: 'ltr', fontVariant: ['tabular-nums'] }, style]}
    >
      {ltr(children)}
    </AppText>
  );
}
