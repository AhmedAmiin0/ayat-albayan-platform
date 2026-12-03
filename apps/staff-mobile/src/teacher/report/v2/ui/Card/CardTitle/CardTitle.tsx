import { View } from 'react-native';
import { t, type, useTheme, AppText } from '@ab/mobile-kit';
import type { CardTitleProps } from './CardTitle.types';

/** The card's heading (with «optional» after it) and a faint aside at the other end. */
export function CardTitle({ title, aside, optional }: CardTitleProps) {
  const { color } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 8,
      }}
    >
      <AppText
        accessibilityRole="header"
        style={{
          fontFamily: type.ui[700],
          fontSize: type.size.base,
          lineHeight: type.lineHeight(type.size.base),
          color: color.ink,
        }}
      >
        {title}
        {optional ? (
          <AppText
            style={{ fontFamily: type.ui[500], fontSize: type.size.xs, color: color.ink3 }}
          >{` ${t.reports.v2.optional}`}</AppText>
        ) : null}
      </AppText>
      {aside ? (
        <AppText
          style={{ fontFamily: type.ui[400], fontSize: type.size['2xs'], color: color.ink3 }}
        >
          {aside}
        </AppText>
      ) : null}
    </View>
  );
}
