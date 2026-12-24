export interface CardActionsProps {
  /** The card's name, for the move button's spoken name. */
  name: string;
  canChat: boolean;
  canMove: boolean;
  busy: boolean;
  /** None on a deal card: a deal has no chat button. */
  onChat?: () => void;
  onMove: () => void;
}
