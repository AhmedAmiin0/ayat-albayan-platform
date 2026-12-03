import { Pressable, View } from 'react-native';
import { AppText } from '@ab/mobile-kit';
import type { SummaryColumnProps } from './SummaryColumn.types';
import { useSummaryColumn } from './use-summary-column';

export function SummaryColumn(props: SummaryColumnProps) {
  const c = useSummaryColumn(props);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.active }}
      accessibilityLabel={c.a11yLabel}
      onPress={c.press}
      style={c.pressStyle}
    >
      {/* The dot hangs before the number, so each number stays centred like its label. */}
      <View>
        {props.act ? <View style={c.dotStyle} /> : null}
        <AppText style={c.countStyle}>{String(props.count)}</AppText>
      </View>
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        maxFontSizeMultiplier={1.6}
        style={c.labelStyle}
      >
        {props.label}
      </AppText>
    </Pressable>
  );
}
