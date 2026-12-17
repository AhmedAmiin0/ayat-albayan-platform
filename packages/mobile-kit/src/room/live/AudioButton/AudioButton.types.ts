import type { ComponentType } from 'react';
import type { AudioOutput } from '../../model/audio-output';

export type Shown = AudioOutput | 'system';

export interface OutputLook {
  label: string;
  Icon: ComponentType<{ color: string }>;
}

export interface AudioButtonProps {
  output: AudioOutput | null;
  onPress: () => void;
}
