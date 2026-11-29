export type PlayerIconName = 'play' | 'pause' | 'back' | 'forward';

export interface PlayerIconProps {
  name: PlayerIconName;
  color: string;
  size?: number;
}
