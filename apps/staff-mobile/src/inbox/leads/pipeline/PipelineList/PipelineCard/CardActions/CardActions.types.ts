export interface CardActionsProps {
  /** The card's name, for the move button's spoken name. */
  name: string;
  canChat: boolean;
  canMove: boolean;
  busy: boolean;
  onChat: () => void;
  onMove: () => void;
}
