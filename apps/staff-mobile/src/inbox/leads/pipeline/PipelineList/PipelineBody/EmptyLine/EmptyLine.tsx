import { View } from 'react-native';
import { Button, EmptyState, space, t } from '@ab/mobile-kit';
import type { EmptyLineProps } from './EmptyLine.types';

/** The empty list: an empty stage, or an empty mine filter with a button to show everyone. */
export function EmptyLine({ kind, onShowAll }: EmptyLineProps) {
  if (kind === 'none') return null;
  return kind === 'stage' ? (
    <EmptyState title={t.crm.pipeline.states.empty} />
  ) : (
    <View style={{ gap: space[2] }}>
      <EmptyState title={t.crm.pipeline.states.emptyMine} />
      <Button label={t.crm.pipeline.states.showAll} variant="secondary" onPress={onShowAll} />
    </View>
  );
}
