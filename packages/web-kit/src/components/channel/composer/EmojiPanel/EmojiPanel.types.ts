export interface Props {
  onPick: (emoji: string) => void;
  /** Esc in the grid: closes it (focus back on the box), never the panel around the chat. */
  onClose: () => void;
}
