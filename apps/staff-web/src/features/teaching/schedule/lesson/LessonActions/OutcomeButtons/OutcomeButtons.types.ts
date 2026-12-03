import type { StatusRouteEvent } from '@ab/schedule';

export interface OutcomeButtonsProps {
  outcomes: StatusRouteEvent[];
  size: 'md' | 'lg';
  busy: boolean;
  onOutcome: (event: StatusRouteEvent) => void;
}
