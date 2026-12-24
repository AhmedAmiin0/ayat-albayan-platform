import { View } from 'react-native';
import { Button, space, t } from '@ab/mobile-kit';
import type { CardActionsProps } from './CardActions.types';

/** the chat button and move-to, both secondary (docs/07: one filled button a screen). */
export function CardActions(p: CardActionsProps) {
  return (
    <View
      testID="pipeline-card-actions"
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}
    >
      {p.canChat && p.onChat ? (
        <Button label={t.crm.pipeline.card.chat} variant="secondary" onPress={p.onChat} />
      ) : null}
      {p.canMove ? (
        <Button
          label={t.crm.pipeline.card.move}
          variant="secondary"
          busy={p.busy}
          ref={p.moveRef}
          accessibilityLabel={t.crm.pipeline.card.moveSpoken.replace('{name}', p.name)}
          onPress={p.onMove}
        />
      ) : null}
    </View>
  );
}
