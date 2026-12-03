import type { GateAsk } from '@/features/messaging/messaging/MessagingSwitch/MessagingSwitch.types';

export interface SwitchButtonProps {
  enabled: boolean;
  pending: boolean;
  onAsk: (next: GateAsk) => void;
}
