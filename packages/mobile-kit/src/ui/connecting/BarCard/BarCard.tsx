import { View } from 'react-native';
import { type, useTheme } from '../../../theme';
import { AppText } from '../../primitives/AppText';
import { CheckBadge } from '../CheckBadge';
import { ConnectingDots } from '../ConnectingDots';
import { CARD, HINT, LINE, TITLE } from './bar-card.style';
import type { BarCardProps } from './BarCard.types';
import { useBarCard } from './use-bar-card';

export function BarCard({ phase, still, gutter }: BarCardProps) {
  const { color } = useTheme();
  const { look, title, hint, label } = useBarCard(phase);
  return (
    <View
      testID="connecting-bar"
      accessible
      accessibilityRole="text"
      accessibilityLiveRegion="polite"
      accessibilityLabel={label}
      style={[
        CARD,
        {
          marginHorizontal: gutter,
          alignItems: hint === null ? 'center' : 'flex-start',
          backgroundColor: look.bg,
        },
      ]}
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
        {hint === null ? null : (
          <AppText
            style={{
              color: color.act,
              fontFamily: type.ui[400],
              fontSize: HINT,
              lineHeight: type.lineHeight(HINT),
            }}
          >
            {hint}
          </AppText>
        )}
      </View>
    </View>
  );
}
