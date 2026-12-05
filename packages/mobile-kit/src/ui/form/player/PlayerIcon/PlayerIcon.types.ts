export type PlayerIconName = 'play' | 'pause' | 'back' | 'forward';

/** One player glyph in the given colour, hidden from screen readers (the button speaks). */
export interface PlayerIconProps {
  name: PlayerIconName;
  color: string;
  size?: number;
}
