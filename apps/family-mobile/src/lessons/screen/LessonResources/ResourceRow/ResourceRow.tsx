import { ListRow } from '@ab/mobile-kit';
import type { ResourceRowProps } from './ResourceRow.types';
import { rowOf } from './resource-row.helpers';

export function ResourceRow({ item }: ResourceRowProps) {
  const { subtitle, onPress, hint } = rowOf({ item });
  return (
    <ListRow title={item.title} subtitle={subtitle} onPress={onPress} accessibilityHint={hint} />
  );
}
