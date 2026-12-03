export interface SwitchButtonProps {
  enabled: boolean;
  pending: boolean;
  onAsk: (next: 'on' | 'off') => void;
}
