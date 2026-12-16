import { View } from 'react-native';
import { shape, useTheme } from '../../../theme';
import { EmptyMark } from './EmptyMark';
import { EmptyTitle } from './EmptyTitle';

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
      <EmptyTitle>{title}</EmptyTitle>
    </View>
  );
}
