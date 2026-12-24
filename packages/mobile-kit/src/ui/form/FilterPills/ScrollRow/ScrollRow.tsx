import { ScrollView } from 'react-native';
import { PillSlot } from './PillSlot';
import type { ScrollRowProps } from './ScrollRow.types';
import { useScrollRow } from './use-scroll-row';

export function ScrollRow(props: ScrollRowProps) {
  const r = useScrollRow(props);
  return (
    <ScrollView
      ref={r.ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole={props.role}
      accessibilityLabel={props.accessibilityLabel}
      // RN gives a horizontal ScrollView flexGrow 1, which stretched pills beside a flex: 1 list.
      style={{ flexGrow: 0, flexShrink: props.dense ? 1 : 0 }}
      contentContainerStyle={{ ...r.spread, paddingVertical: 4 }}
    >
      {props.follow === undefined
        ? props.children
        : r.slots.map((s) => (
            <PillSlot key={s.value} value={s.value} onLayout={r.onSlotLayout}>
              {s.pill}
            </PillSlot>
          ))}
    </ScrollView>
  );
}
