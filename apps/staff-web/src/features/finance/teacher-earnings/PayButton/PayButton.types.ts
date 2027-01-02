export interface PayButtonProps {
  /** How many lessons are ticked; 0 pays without choosing. */
  chosen: number;
  disabled: boolean;
  onPay: () => void;
}
