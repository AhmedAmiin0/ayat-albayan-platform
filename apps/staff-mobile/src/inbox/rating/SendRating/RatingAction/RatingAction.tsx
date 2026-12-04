import { t, Button } from '@ab/mobile-kit';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import type { RatingActionProps } from './RatingAction.types';

export function RatingAction(p: RatingActionProps) {
  if (!p.asking)
    return (
      <Button
        variant="secondary"
        label={t.inbox.rating.send}
        disabled={!p.canAsk}
        onPress={p.onAsk}
      />
    );
  return (
    <InlineConfirm
      message={t.mobileLeads.ratingConfirm.replace('{name}', p.name)}
      confirmLabel={p.pending ? t.inbox.rating.sending : t.inbox.rating.send}
      busy={p.pending}
      onConfirm={p.onConfirm}
      onCancel={p.onCancel}
    />
  );
}
