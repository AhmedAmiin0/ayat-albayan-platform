import { unlessReopenable } from '@ab/client-core';
import { router, type Href } from 'expo-router';
import { Linking } from 'react-native';
import { backToRunningRoom, handOff, liveKitNative } from '@ab/mobile-kit/room';
import type { RoomJoinResult, RoomTarget } from '@ab/schedule';
import { roomRoute, roomWebUrl, type RoomEntry } from './join-target';
import { roomMode } from './room-mode';
import { sendJoin } from './fetch-join';
import { usePublicConfig } from '@/core/lib/query/public-config';

/** settings.meetings_in_app (public, default on): rooms open inside the app (docs/35). */
export const useRoomsInApp = (): boolean => usePublicConfig().meetings_in_app;

/** A page sheet's slide-out: the room is pushed once it is gone. */
const SHEET_CLOSE_MS = 350;

interface OpenOptions extends RoomEntry {
  /**
   * The press sits in a page sheet (a Modal): it closes first, else Android keeps the Modal's
   * window above the new room screen.
   */
  closeSheet?: (() => void) | undefined;
  /**
   * The press sits on a screen that must not stay (a link opened from a cold start): this replaces
   * it once the join succeeds, so the room's back and the browser's return land there.
   */
  beneath?: Href;
}

const afterSheet = (): Promise<void> => new Promise((r) => setTimeout(r, SHEET_CLOSE_MS));

/** A lesson ended for everyone that may still reopen opens its room (null): no token to hand. */
const joinOrEnded = (target: RoomTarget): Promise<RoomJoinResult | null> =>
  unlessReopenable(sendJoin(target));

/** Falls back to the browser when LiveKit is missing, never a room screen that cannot start. */
async function enter(target: RoomTarget, inApp: boolean, options: OpenOptions) {
  const answer = await joinOrEnded(target);
  if (options.beneath !== undefined) router.replace(options.beneath);
  if (roomMode(inApp, (await liveKitNative()) !== null) === 'browser') {
    await Linking.openURL(roomWebUrl(target));
    return;
  }
  if (answer) handOff(target, answer);
  if (options.closeSheet) {
    options.closeSheet();
    await afterSheet();
  }
  router.push(roomRoute(target, options));
}

/** In a room already (the chat banner over it), back to it: no second join, no second room. */
export async function openRoom(target: RoomTarget, inApp: boolean, options: OpenOptions = {}) {
  if (backToRunningRoom()) return;
  await enter(target, inApp, options);
}
