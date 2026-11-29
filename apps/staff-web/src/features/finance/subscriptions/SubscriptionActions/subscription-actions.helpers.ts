import type { SubscriptionHandlers } from './SubscriptionActions.types';

/** The pause button resumes a paused course and pauses any other. */
export const pauseToggle = (h: SubscriptionHandlers, paused: boolean) =>
  paused ? h.onResume : h.onPause;
