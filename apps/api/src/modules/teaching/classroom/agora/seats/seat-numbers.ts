import { randomInt } from 'node:crypto';
import type { SeatNumbers } from './agora-seats.types';

type Draw = (min: number, end: number) => number;

/** 31 bits, as agoraUidSchema and agora_seats hold them. */
const MAX = 0x7fff_ffff;

/** Any number but the seat's own, each as likely as the next. */
export function newScreenNumber(uid: number, draw: Draw = randomInt): number {
  const other = draw(1, MAX);
  return other < uid ? other : other + 1;
}

/** Random, never counted up: a number must not tell how many seats there are or name the next. */
export function newSeatNumbers(draw: Draw = randomInt): SeatNumbers {
  const uid = draw(1, MAX + 1);
  return { uid, screen_uid: newScreenNumber(uid, draw) };
}
