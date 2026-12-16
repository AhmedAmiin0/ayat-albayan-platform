import { View } from 'react-native';
import { IconLine } from '../../../chat-ui/icons/icon-line';
import { type, useTheme } from '../../../theme';
import { AppText } from '../../../ui/primitives/AppText';
import { Button } from '../../../ui/primitives/Button';
import { CARD_STYLE as S } from './channel-card-bubble.helpers';
import type { ChannelCardBubbleProps } from './ChannelCardBubble.types';
import { useChannelCardBubble } from './use-channel-card-bubble';

/**
 * A lesson flow card (docs/72 Part 7): a centred notice from the academy, never a person's
 * bubble; read whole by a screen reader, with the actions this viewer has as their own buttons.
 */
export function ChannelCardBubble(p: ChannelCardBubbleProps) {
  const { color } = useTheme();
  const { lines, words, path, badge, answers, opens, label } = useChannelCardBubble(p);
  return (
    <View
      testID="channel-card"
      style={[S.shell, { backgroundColor: color.raised, borderColor: color.rule }]}
    >
      <View accessible accessibilityRole="text" accessibilityLabel={label} style={S.row}>
        <View style={[S.badge, { backgroundColor: badge.bg }]}>
          <IconLine color={badge.ink} d={path} />
        </View>
        <View style={S.words}>
          <AppText style={{ color: color.ink, fontFamily: type.ui[600], fontSize: type.size.sm }}>
            {lines.title}
          </AppText>
          {lines.detail ? (
            <AppText style={{ color: color.ink2, fontSize: type.size.sm }}>{lines.detail}</AppText>
          ) : null}
        </View>
        <AppText style={{ color: color.ink3, fontSize: type.size.xs }}>{p.time}</AppText>
      </View>
      {answers ? (
        <View style={S.actions}>
          <View style={S.action}>
            <Button label={words.accept} onPress={() => p.onAccept?.()} disabled={p.pending} />
          </View>
          <View style={S.action}>
            <Button
              label={words.decline}
              variant="secondary"
              onPress={() => p.onDecline?.()}
              disabled={p.pending}
            />
          </View>
        </View>
      ) : null}
      {opens ? (
        <Button label={words.open} variant="secondary" onPress={() => p.onOpen?.()} />
      ) : null}
    </View>
  );
}
