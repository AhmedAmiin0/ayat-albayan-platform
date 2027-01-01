import { createStore } from 'zustand/vanilla';
import type { RoomHeldState } from './room-held.types';

/** Is a room open on this device, whatever screen is over it? */
export const roomHeld = createStore<RoomHeldState>()(() => ({ held: false }));
