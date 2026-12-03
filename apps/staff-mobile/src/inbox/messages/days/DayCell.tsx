import { type CellRendererProps, View } from 'react-native';
import type { DayRow } from './day-separators';
import { useCellFrame } from './use-cell-frame';

/**
 * The thread's CellRendererComponent: VirtualizedList's own cell wrapper (its style and onLayout
 * kept), that also reports the cell's frame in the content, so the floating day knows where each
 * inline separator is (top-band).
 */
export function DayCell({
  item,
  style,
  onLayout,
  onFocusCapture,
  children,
}: CellRendererProps<DayRow>) {
  const report = useCellFrame(item.id);
  // The list's own cell passes onFocusCapture to its View too; ViewProps does not type it.
  const focus = { onFocusCapture };
  return (
    <View
      {...focus}
      style={style}
      onLayout={(e) => {
        onLayout?.(e);
        report(item.id, e.nativeEvent.layout);
      }}
    >
      {children}
    </View>
  );
}
