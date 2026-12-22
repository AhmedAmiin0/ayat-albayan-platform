import { View } from 'react-native';
import { Button, space, t } from '@ab/mobile-kit';
import type { CardActionsProps } from './CardActions.types';

const P = t.crm.pipeline.card;

/** the chat button and move-to, both secondary (docs/07: one filled button a screen). */
export function CardActions(p: CardActionsProps) {
  return (
    <View style={{ flexDirection: 'row', gap: space[2] }}>
      {p.canChat ? <Button label={P.chat} variant="secondary" onPress={p.onChat} /> : null}
      {p.canMove ? (
        <Button
          label={P.move}
          variant="secondary"
          busy={p.busy}
          accessibilityLabel={P.moveSpoken.replace('{name}', p.name)}
          onPress={p.onMove}
        />
      ) : null}
    </View>
  );
}
