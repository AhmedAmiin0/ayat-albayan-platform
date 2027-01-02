import type { ComponentType } from 'react';
import type { ParticipantTileProps } from '../ParticipantTile.types';

export type CornerProps = Pick<ParticipantTileProps, 'tile' | 'actions'>;

/** The one action a tile's corner offers. */
export interface CornerAction {
  label: string;
  onPress: () => void;
  busy: boolean;
  Icon: ComponentType<{ color: string }>;
}
