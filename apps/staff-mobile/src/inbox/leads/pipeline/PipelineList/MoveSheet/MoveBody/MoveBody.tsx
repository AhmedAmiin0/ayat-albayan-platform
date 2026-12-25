import { View } from 'react-native';
import { AppText, InlineConfirm, space, t, type, useTheme } from '@ab/mobile-kit';
import { reasonText } from '@/inbox/leads/pipeline/pipeline-words';
import { leadStageRow, StageRow } from '@/inbox/leads/pipeline/PipelineList/MoveSheet/StageRow';
import type { MoveBodyProps } from './MoveBody.types';

/** A locked card: one sentence. A confirm: it alone. Else every stage with its answer. */
export function MoveBody(p: MoveBodyProps) {
  const { color } = useTheme();
  const { card, confirm } = p;
  if (card.locked)
    return (
      <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>
        {t.crm.pipeline.locked[card.locked]}
      </AppText>
    );
  return confirm === null ? (
    <View style={{ gap: space[2] }}>
      {card.moves.map((move) => (
        <StageRow
          key={move.stage}
          row={leadStageRow(move, p.clock)}
          onPick={() => p.onPick(move)}
        />
      ))}
    </View>
  ) : (
    <InlineConfirm
      message={reasonText(confirm, p.clock)}
      confirmLabel={t.crm.pipeline.move.confirm}
      cancelLabel={t.crm.pipeline.move.back}
      busy={p.busy}
      onConfirm={() => p.onConfirm(confirm)}
      onCancel={p.onBack}
    />
  );
}
