import { View } from 'react-native';
import { RatingAction } from './RatingAction';
import { RatingNotes } from './RatingNotes';
import type { SendRatingProps } from './SendRating.types';
import { useSendRating } from './use-send-rating';

export function SendRating({ thread }: SendRatingProps) {
  const r = useSendRating(thread);
  if (!r.guardian) return null;
  return (
    <View style={{ gap: 4 }}>
      <RatingAction
        asking={r.asking}
        name={r.name}
        pending={r.send.isPending}
        canAsk={r.canAsk}
        onConfirm={() => r.send.mutate()}
        onCancel={r.cancel}
        onAsk={r.ask}
      />
      <RatingNotes {...r.notes} />
    </View>
  );
}
