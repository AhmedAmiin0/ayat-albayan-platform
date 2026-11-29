import { View } from 'react-native';
import { space, type, useTheme } from '../../../theme';
import { AppText } from '../../primitives/AppText';
import type { SectionProps } from './Section.types';

/** A titled block inside a screen: 14pt ink-2 heading, then its content. */
export function Section({ title, children, testID }: SectionProps) {
  const { color } = useTheme();
  const heading = {
    fontFamily: type.ui[600],
    fontSize: type.size.sm,
    lineHeight: type.lineHeight(type.size.sm),
    color: color.ink2,
  };
  return (
    <View testID={testID} style={{ gap: space[2] }}>
      <AppText accessibilityRole="header" style={heading}>
        {title}
      </AppText>
      {children}
    </View>
  );
}
