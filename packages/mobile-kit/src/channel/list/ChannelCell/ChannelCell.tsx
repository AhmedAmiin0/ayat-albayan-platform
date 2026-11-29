import { View } from 'react-native';
import type { ChannelCellProps } from './ChannelCell.types';
import { useChannelCell } from './use-channel-cell';

/**
 * The thread's CellRendererComponent: VirtualizedList's own cell (its style and onLayout kept) that
 * also reports the cell's frame in the content, so the floating day knows where each inline chip
 * is (top-band).
 */
export function ChannelCell({ item, style, onLayout, children }: ChannelCellProps) {
  const { onCellLayout } = useChannelCell({ item, onLayout });
  return (
    <View style={style} onLayout={onCellLayout}>
      {children}
    </View>
  );
}
