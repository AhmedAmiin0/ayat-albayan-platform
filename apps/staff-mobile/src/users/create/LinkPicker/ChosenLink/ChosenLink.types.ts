import type { LinkCandidate } from '@ab/shared';
import type { TextStyle, ViewStyle } from 'react-native';

export interface ChosenLinkProps {
  value: LinkCandidate;
  locked: boolean;
  onChange: (value: LinkCandidate | null) => void;
  box: ViewStyle;
  text: TextStyle;
}
