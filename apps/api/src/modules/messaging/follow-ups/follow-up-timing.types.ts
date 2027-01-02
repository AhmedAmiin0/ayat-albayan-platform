import type { SlotWindow } from './follow-up-slots';

/** The follow_up_slots stages (hours after the last message) and its slot window. */
export type FollowUpWindow = { hours: readonly number[] } & SlotWindow;
