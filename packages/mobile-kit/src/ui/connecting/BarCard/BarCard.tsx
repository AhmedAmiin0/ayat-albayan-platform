import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { AppText } from '../../primitives/AppText';
import { type, useTheme } from '../../../theme';
import { CheckBadge } from '../CheckBadge';
import { ConnectingDots } from '../ConnectingDots';
import type { BarCardProps } from './BarCard.types';
import { TITLE, HINT, LINE, barLook, cardStyle } from './bar-card.helpers';

export function BarCard({ phase, still, gutter }: BarCardProps) {
  const { color } = useTheme();
  const look = barLook(phase, color);
  const c = t.mobile.connection;
  const title = phase === 'connected' ? c.connected : c.connecting;
  return (
    <View
      testID="connecting-bar"
      accessible
      accessibilityRole="text"
      accessibilityLiveRegion="polite"
      accessibilityLabel={phase === 'check' ? `${title} ${c.checkInternet}` : title}
      style={cardStyle(phase, gutter, look.bg)}
    >
      <View style={{ height: LINE, justifyContent: 'center' }}>
        {phase === 'connected' ? (
          <CheckBadge still={still} />
        ) : (
          <ConnectingDots color={look.dots} still={still} />
        )}
      </View>
      <View style={{ flexShrink: 1 }}>
        <AppText
          style={{ color: look.ink, fontFamily: type.ui[600], fontSize: TITLE, lineHeight: LINE }}
        >
          {title}
        </AppText>
        {phase === 'check' ? (
          <AppText
            style={{
              color: color.act,
              fontFamily: type.ui[400],
              fontSize: HINT,
              lineHeight: type.lineHeight(HINT),
            }}
          >
            {c.checkInternet}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}
