export interface VoiceButtonProps {
  playing: boolean;
  /** Fetching the URL or buffering: the ring in place of the icon. */
  busy: boolean;
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
}

export type Glyph = 'busy' | 'pause' | 'play';
