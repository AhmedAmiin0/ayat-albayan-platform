import type { TextStyle, ViewStyle } from 'react-native';

export interface ResumeLineProps {
  /** Where the player is now, in seconds. */
  position: number;
  /** The saved stop, in seconds. */
  from: number;
  onStartOver: () => void;
}

export interface ResumeLineView {
  /** Shown while the saved stop is ahead of the start. */
  shown: boolean;
  label: string;
  row: ViewStyle;
  note: TextStyle;
  link: TextStyle;
}
