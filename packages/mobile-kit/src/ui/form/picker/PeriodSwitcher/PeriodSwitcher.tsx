import { Pressable, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape, type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import { Arrow } from './Arrow';
import { headStyle } from './period-switcher.helpers';
import type { PeriodSwitcherProps } from './PeriodSwitcher.types';

/** A long label on a narrow phone or with large text shrinks on its line instead of wrapping. */
const MIN_LABEL_SCALE = 0.7;

/** Arrows mirrored in RTL (docs/07 §14.8); the today pill is 28pt with a 44pt hit area. */
export function PeriodSwitcher(props: PeriodSwitcherProps) {
  const { color } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Arrow
        label={props.prevLabel}
        to="prev"
        onPress={props.onPrev}
        disabled={props.canPrev === false}
      />
      <AppText
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={MIN_LABEL_SCALE}
        style={{ flex: 1, minWidth: 0, textAlign: 'center', ...headStyle(color.ink) }}
      >
        {props.label}
      </AppText>
      {props.current ? null : (
        <Pressable
          accessibilityRole="button"
          onPress={props.onToday}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: shape.radius.pill,
            backgroundColor: color.lapisWash,
          }}
        >
          <AppText
            style={{
              fontFamily: type.ui[600],
              fontSize: type.size.xs,
              lineHeight: 20,
              color: color.lapis,
            }}
          >
            {t.schedule.today}
          </AppText>
        </Pressable>
      )}
      <Arrow label={props.nextLabel} to="next" onPress={props.onNext} />
    </View>
  );
}
