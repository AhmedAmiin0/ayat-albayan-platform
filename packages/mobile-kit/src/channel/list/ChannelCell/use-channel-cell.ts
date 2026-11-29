import { use } from 'react';
import { useFrameGone } from '../use-day-cover';
import type { ChannelCellProps } from './ChannelCell.types';
import { CellFrames } from './channel-cell.context';

export function useChannelCell({ item }: Pick<ChannelCellProps, 'item'>) {
  const report = use(CellFrames);
  const key = item.message.id;
  useFrameGone(report, key);
  return { report, key };
}
