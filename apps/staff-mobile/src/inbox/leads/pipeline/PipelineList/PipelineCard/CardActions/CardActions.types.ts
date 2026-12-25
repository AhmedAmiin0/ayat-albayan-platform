import type { Ref } from 'react';
import type { View } from 'react-native';

export interface CardActionsProps {
  /** The card's name, for the move button's spoken name. */
  name: string;
  canChat: boolean;
  canMove: boolean;
  busy: boolean;
  /** The move button, where the reader returns when the move sheet closes. */
  moveRef?: Ref<View>;
  onChat: () => void;
  onMove: () => void;
}
