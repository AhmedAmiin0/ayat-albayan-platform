export interface VoiceBubbleProps {
  id: string;
  url: string;
  durationMs: number | null;
  /** The message's menu, as a long press on the play button. */
  onLongPress?: () => void;
}
