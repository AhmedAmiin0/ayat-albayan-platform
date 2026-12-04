import { View } from 'react-native';
import { DeleteConfirm, ReplyRow } from '@/inbox';
import { RowActions } from './RowActions';
import type { SharedReplyRowProps } from './SharedReplyRow.types';

/** A reply opens its editor; its delete asks for a confirmation under the row. */
export function SharedReplyRow({ reply, index, count, screen }: SharedReplyRowProps) {
  return (
    <View>
      <ReplyRow
        reply={reply}
        onPress={() => screen.setEditing({ reply })}
        trailing={
          <RowActions
            reply={reply}
            first={index === 0}
            last={index === count - 1}
            busy={screen.move.isPending}
            onMove={(direction) => screen.move.mutate({ id: reply.id, direction })}
            onDelete={() => screen.setDeleting(reply.id)}
          />
        }
      />
      {screen.deleting === reply.id ? (
        <DeleteConfirm reply={reply} onDone={() => screen.setDeleting(null)} />
      ) : null}
    </View>
  );
}
