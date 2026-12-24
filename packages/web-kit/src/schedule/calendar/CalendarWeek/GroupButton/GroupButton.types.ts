import type { GroupBlock } from '@ab/schedule';
import type { CSSProperties } from 'react';

export interface GroupButtonProps {
  block: GroupBlock<unknown>;
  date: string;
  style: CSSProperties;
  onPress: () => void;
}
