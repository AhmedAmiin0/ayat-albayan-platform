import type { UserRole } from '@ab/catalog';
import { roomHeld } from '@ab/client-core';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { ROOM_SWITCH } from './link-app.fixture';
import { mockApi, openLink } from './link-harness.fixture';
import { catchLinks } from './warm-link.fixture';

/** The lesson whose room runs while another link is pressed. */
const RUNNING = '22222222-2222-4222-8222-222222222222';
export const ROOM_PATH = `/room/lesson/${RUNNING}`;

/** Every time the running room was let go of since the link tests were reset. */
const drops: boolean[] = [];
roomHeld.subscribe(({ held }) => void (held || drops.push(true)));

/** The reader in a running lesson's room, over their landing, with other apps' links heard. */
export async function enterRoom(role: UserRole, landing: string) {
  catchLinks();
  const router = await openLink(role, landing);
  await act(async () => nav.push(ROOM_PATH));
  drops.length = 0;
  return router;
}

const HIDDEN = { includeHiddenElements: true };

/** Leaves the room, or joins it, also beneath another screen; its own screen stays, as the real. */
export const switchRoom = async () =>
  fireEvent.press(screen.getByRole('button', { name: ROOM_SWITCH, ...HIDDEN }));

export const back = () => act(async () => nav.back());

/** The room was never let go of, and no join was asked for. */
export const undisturbed = () => ({
  held: roomHeld.getState().held,
  drops: drops.length,
  joins: mockApi.writes().length,
});
export const UNDISTURBED = { held: true, drops: 0, joins: 0 };
