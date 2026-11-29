import { View } from 'react-native';
import type { ChannelCellProps } from './ChannelCell.types';
import { useChannelCell } from './use-channel-cell';

/**
 * The thread's CellRendererComponent: VirtualizedList's own cell (its style and onLayout kept) that
 * also reports the cell's frame in the content, so the floating day knows where each inline chip
 * is (top-band).
 */
export function ChannelCell({ item, style, onLayout, children }: ChannelCellProps) {
  const { report, key } = useChannelCell({ item });
  return (
    <View
      style={style}
      onLayout={(e) => {
        onLayout?.(e);
        report(key, e.nativeEvent.layout);
      }}
    >
      {children}
    </View>
  );
}
