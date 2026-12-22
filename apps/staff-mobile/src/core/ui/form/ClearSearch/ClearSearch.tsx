import { CloseIcon, IconButton, t, useTheme } from '@ab/mobile-kit';
import { Platform, View } from 'react-native';
import type { ClearSearchProps } from './ClearSearch.types';

/** Android only: iOS draws its own inside the box (the input's clearButtonMode). */
export function ClearSearch({ shown, onPress }: ClearSearchProps) {
  const { color } = useTheme();
  if (!shown || Platform.OS !== 'android') return null;
  return (
    <View style={{ position: 'absolute', end: 0, top: 0 }}>
      <IconButton label={t.teacherBoard.clearSearch} onPress={onPress}>
        <CloseIcon color={color.ink3} />
      </IconButton>
    </View>
  );
}
