import { View } from 'react-native';
import { t, type, useTheme, AppText, ltr } from '@ab/mobile-kit';
import type { PriceBlockProps } from './PriceBlock.types';

const p = t.pricing;

/** The package price, read out when it changes, and the saving against the single price. */
export function PriceBlock({ quote: q, money }: PriceBlockProps) {
  const { color } = useTheme();
  return (
    <View>
      <AppText style={{ fontFamily: type.ui[500], fontSize: type.size.xs, color: color.ink2 }}>
        {q.students > 1 ? `${p.packagePrice} ${p.perStudent}` : p.packagePrice}
      </AppText>
      {/* Android reads the new price out when it changes (docs/07 a11y). */}
      <AppText
        accessibilityLiveRegion="polite"
        style={{
          fontFamily: type.display,
          fontSize: type.size.h1,
          lineHeight: type.lineHeight(type.size.h1, true),
          color: color.ink,
        }}
      >
        {money(q.price)}
      </AppText>
      {q.savingsPct !== null && q.insteadOf !== null ? (
        <AppText style={{ fontFamily: type.ui[600], fontSize: type.size.sm, color: color.ok }}>
          {`${p.saveLabel} ${ltr(`${q.savingsPct}%`)} · ${p.insteadOf} ${money(q.insteadOf)}`}
        </AppText>
      ) : null}
    </View>
  );
}
