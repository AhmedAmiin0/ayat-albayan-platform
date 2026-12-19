import { Checkbox } from '@ab/mobile-kit';
import { View } from 'react-native';
import type { SelectableRowProps } from './SelectableRow.types';
import { useSelectableRow } from './use-selectable-row';

/**
 * While messages are being picked a row is one checkbox: a tap picks or drops it, and the bubble
 * inside takes no touches (no long press, no swipe).
 */
export function SelectableRow(props: SelectableRowProps) {
  const row = useSelectableRow(props);
  if (!row.selecting) return props.children;
  return (
    <Checkbox label={row.label} checked={row.picked} onChange={row.toggle} inset>
      <View pointerEvents="none">{props.children}</View>
    </Checkbox>
  );
}
