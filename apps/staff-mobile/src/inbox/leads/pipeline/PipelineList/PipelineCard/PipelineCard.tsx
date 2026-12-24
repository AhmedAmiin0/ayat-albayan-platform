import { View } from 'react-native';
import { AppText, shape, space, t, type, useTheme } from '@ab/mobile-kit';
import { leadAge } from '@/inbox/shared/format';
import { cardName, lastLine } from '@/inbox/leads/pipeline/pipeline-words';
import { CardActions } from './CardActions';
import { CardOwner } from './CardOwner';
import type { PipelineCardProps } from './PipelineCard.types';

/** One lead (PipelinePhone board): name, owner, channel and age; the goal or last message. */
export function PipelineCard(p: PipelineCardProps) {
  const { color } = useTheme();
  const { card } = p;
  const name = cardName(card);
  const second = card.goal ?? card.last_preview;
  const last = lastLine(card, p.clock, p.ownersShown);
  const muted = { fontSize: type.size.sm, color: color.ink3 };
  const meta = `${t.crm.inbox.channel[card.channel]} · ${leadAge(card.last_at, p.clock.now)}`;
  return (
    <View
      testID={`pipeline-card-${card.lead_id}`}
      style={{
        gap: space[1],
        padding: space[3],
        borderRadius: shape.radius.lg,
        borderWidth: 1,
        borderColor: color.rule,
        backgroundColor: color.raised,
        opacity: p.busy ? 0.5 : 1,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <AppText style={{ flex: 1, minWidth: 0, fontFamily: type.ui[600], color: color.ink }}>
          {name}
        </AppText>
        {p.ownersShown ? <CardOwner owner={card.owner} /> : null}
      </View>
      <AppText style={muted}>{meta}</AppText>
      {card.other_number ? (
        <AppText style={muted}>{t.crm.pipeline.card.otherNumber}</AppText>
      ) : null}
      {second ? (
        <AppText numberOfLines={2} style={{ fontSize: type.size.sm, color: color.ink2 }}>
          {second}
        </AppText>
      ) : null}
      {last ? <AppText style={muted}>{last}</AppText> : null}
      <CardActions
        name={name}
        canChat={p.canChat}
        canMove={p.canMove}
        busy={p.busy}
        moveRef={p.ref}
        onChat={() => p.onChat(card)}
        onMove={() => p.onMove(card)}
      />
    </View>
  );
}
