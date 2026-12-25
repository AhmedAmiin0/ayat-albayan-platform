import { View } from 'react-native';
import { AppText, space, t, type, useTheme } from '@ab/mobile-kit';
import { dealContactName, dealMeta, dealTitle } from '@/inbox/leads/pipeline/deal-words';
import { CardActions, CardOwner, cardBox } from '@/inbox/leads/pipeline/PipelineList/PipelineCard';
import type { DealCardProps } from './DealCard.types';

/** One deal: its title and owner's initial; the contact, channel and age; «no owner». */
export function DealCard({ card, now, ownersShown, canMove, busy, onMove, ref }: DealCardProps) {
  const { color } = useTheme();
  const muted = { fontSize: type.size.sm, color: color.ink3 };
  const noOwner = ownersShown && card.owner === null;
  return (
    <View testID={`deal-card-${card.deal_id}`} style={cardBox(color, busy)}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space[2] }}>
        <AppText style={{ flex: 1, minWidth: 0, fontFamily: type.ui[600], color: color.ink }}>
          {dealTitle(card)}
        </AppText>
        {ownersShown ? <CardOwner owner={card.owner} /> : null}
      </View>
      <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>
        {dealContactName(card)}
      </AppText>
      <AppText style={muted}>{dealMeta(card, now)}</AppText>
      {noOwner ? <AppText style={muted}>{t.crm.pipeline.owner.none}</AppText> : null}
      <CardActions
        name={dealTitle(card)}
        canChat={false}
        canMove={canMove}
        busy={busy}
        moveRef={ref}
        onMove={() => onMove(card)}
      />
    </View>
  );
}
