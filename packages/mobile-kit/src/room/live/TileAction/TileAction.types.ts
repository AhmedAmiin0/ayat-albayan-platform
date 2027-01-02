import type { ReactNode } from 'react';

export interface TileActionProps {
  label: string;
  onPress: () => void;
  /** Its action runs: taps do nothing until it ends. */
  busy: boolean;
  icon: (ink: string) => ReactNode;
}
