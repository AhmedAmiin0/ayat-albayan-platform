import { unlessReopenable } from '@ab/client-core';
import { router } from 'expo-router';
import { backToRunningRoom, handOff } from '@ab/mobile-kit/room';
import { portalSend } from '@/portal';
import { roomHref, type RoomLink } from './room-way';

/**
 * Join first so a refusal shows under the button; the token is handed to the room in memory. A
 * lesson ended for everyone that may still reopen opens its room anyway: its ended screen retries.
 * In a lesson already, it returns to that room with no second join.
 */
export async function enterRoom(link: RoomLink): Promise<void> {
  if (backToRunningRoom()) return;
  const join = portalSend.join({ studentId: link.studentId, lessonId: link.lessonId });
  const answer = await unlessReopenable(join);
  if (answer) handOff({ kind: 'lesson', id: link.lessonId }, answer);
  router.push(roomHref(link));
}
