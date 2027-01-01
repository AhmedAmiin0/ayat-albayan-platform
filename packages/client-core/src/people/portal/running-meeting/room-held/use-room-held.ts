import { useStore } from 'zustand';
import { roomHeld } from './room-held.store';

/** True while a room is open on this device: nothing offers a second one over it. */
export const useRoomHeld = (): boolean => useStore(roomHeld, (s) => s.held);
