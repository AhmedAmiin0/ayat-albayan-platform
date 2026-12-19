import { callScreenSize, type } from '@ab/catalog';
import { Pressable } from 'react-native';
import { AppText } from '../../../primitives/AppText';
import { HangUpIcon } from '../../call-icons';
import type { DeclinePillProps } from './DeclinePill.types';
import { useDeclinePill } from './use-decline-pill';

/** The small red decline pill under the slider. */
export function DeclinePill({ c, word, label, onDecline }: DeclinePillProps) {
  const { pressStyle } = useDeclinePill({ c });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onDecline}
      style={pressStyle}
    >
      <HangUpIcon color={c.declineInk} size={callScreenSize.hangUp} />
      <AppText
        importantForAccessibility="no"
        style={{
          color: c.declineInk,
          fontFamily: type.ui[600],
          fontSize: type.size.base,
          lineHeight: type.lineHeight(type.size.base),
        }}
      >
        {word}
      </AppText>
    </Pressable>
  );
}
