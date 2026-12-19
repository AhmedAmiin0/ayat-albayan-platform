import { callScreenSize, space, type } from '@ab/catalog';
import { Animated, View } from 'react-native';
import { AppText } from '../../../primitives/AppText';
import { RahlIcon } from '../lesson-call-icons';
import type { CallHeaderProps } from './CallHeader.types';
import { useCallHeader } from './use-call-header';

/** The academy line with its rahl, and the live line with its breathing dot. */
export function CallHeader({ c, still, academy, live }: CallHeaderProps) {
  const { opacity, halo } = useCallHeader({ c, still });
  return (
    <View style={{ alignItems: 'center', gap: space[1] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <RahlIcon color={c.gold} />
        <AppText
          style={{
            color: c.academy,
            fontFamily: type.ui[600],
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
          }}
        >
          {academy}
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <Animated.View
          testID="call-live-dot"
          style={{
            width: callScreenSize.liveDot,
            height: callScreenSize.liveDot,
            borderRadius: callScreenSize.liveDot,
            backgroundColor: c.liveDot,
            boxShadow: halo,
            opacity,
          }}
        />
        <AppText
          style={{
            color: c.muted,
            fontFamily: type.ui[400],
            fontSize: type.size.xs,
            lineHeight: type.lineHeight(type.size.xs),
          }}
        >
          {live}
        </AppText>
      </View>
    </View>
  );
}
