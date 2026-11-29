import { use } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useFrameGone } from '../use-day-cover';
import type { ChannelCellProps } from './ChannelCell.types';
import { CellFrames } from './channel-cell.context';

export function useChannelCell({ item, onLayout }: Pick<ChannelCellProps, 'item' | 'onLayout'>) {
  const report = use(CellFrames);
  const key = item.message.id;
  useFrameGone(report, key);
  const onCellLayout = (e: LayoutChangeEvent): void => {
    onLayout?.(e);
    report(key, e.nativeEvent.layout);
  };
  return { onCellLayout };
}
