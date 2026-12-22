import { View } from 'react-native';
import { AppText, IconButton, IconLine, shape, space, type, useTheme } from '@ab/mobile-kit';
import { FILTER_GLYPH, filterButtonLabel } from '@/core/ui/filters/filter-words';
import type { FilterButtonProps } from './FilterButton.types';

/** Opens a list's filter sheet; the badge counts the filters that narrow the list now. */
export function FilterButton({ count, onPress, testID }: FilterButtonProps) {
  const { color } = useTheme();
  return (
    <IconButton label={filterButtonLabel(count)} onPress={onPress} testID={testID}>
      <IconLine d={FILTER_GLYPH} color={color.lapis} />
      {count === 0 ? null : (
        <View
          testID={testID === undefined ? undefined : `${testID}-badge`}
          style={{
            position: 'absolute',
            top: space[1],
            end: space[1],
            minWidth: space[4],
            height: space[4],
            paddingHorizontal: space[1],
            borderRadius: shape.radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: color.lapisFill,
          }}
        >
          {/* A scaled digit spills out of the fixed badge; the button's name carries the count. */}
          <AppText
            allowFontScaling={false}
            style={{
              fontFamily: type.ui[700],
              fontSize: type.size['2xs'],
              lineHeight: space[4],
              color: color.onLapis,
            }}
          >
            {count}
          </AppText>
        </View>
      )}
    </IconButton>
  );
}
