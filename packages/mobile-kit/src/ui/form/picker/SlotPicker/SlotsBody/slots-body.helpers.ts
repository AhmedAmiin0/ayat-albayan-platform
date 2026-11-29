import type { SlotsRead } from '../SlotPicker.types';
import type { BodyState } from './SlotsBody.types';

export const stateOf = (slots: SlotsRead): BodyState => {
  if (slots.isError) return 'error';
  return slots.data ? 'ready' : 'loading';
};
