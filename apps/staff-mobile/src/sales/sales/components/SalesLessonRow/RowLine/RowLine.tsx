import { View } from 'react-native';
import { type, useTheme, AppText } from '@ab/mobile-kit';
import { StatusWords } from './StatusWords';
import type { RowLineProps } from './RowLine.types';

export function RowLine({ time, timeWidth, who, subtitle, words }: RowLineProps) {
  const { color } = useTheme();
  return (
    <>
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={{
          width: timeWidth,
          fontFamily: type.ui[600],
          fontSize: 15,
          lineHeight: 22,
          color: color.ink2,
          fontVariant: ['tabular-nums'],
        }}
      >
        {time}
      </AppText>
      <View style={{ flex: 1 }}>
        <AppText
          numberOfLines={1}
          style={{ fontFamily: type.ui[600], fontSize: 15, lineHeight: 24, color: color.ink }}
        >
          {who}
        </AppText>
        <AppText
          numberOfLines={1}
          style={{
            fontFamily: type.ui[400],
            fontSize: type.size.xs,
            lineHeight: type.lineHeight(type.size.xs),
            color: color.ink3,
          }}
        >
          {subtitle}
        </AppText>
      </View>
      {words.length > 0 ? <StatusWords words={words} /> : null}
    </>
  );
}
