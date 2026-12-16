import { View } from 'react-native';
import { shape, type, useTheme } from '../../../theme';
import { AppText } from '../../primitives/AppText';
import { EmptyMark } from './EmptyMark';

/** docs/07 §10: dashed box, the empty-state mark, Amiri title. */
export function EmptyState({ title }: { title: string }) {
  const { color } = useTheme();
  return (
    <View
      style={{
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 24,
        paddingVertical: 36,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: color.ruleStrong,
        borderRadius: shape.radius.lg,
      }}
    >
      <EmptyMark />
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
        {title}
      </AppText>
    </View>
  );
}
