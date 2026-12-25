import { z } from 'zod';
import type { LiveRoom } from './room-control.port';

/** protojson sends an int64 as a string; anything that is no positive number is not known. */
const positive = z
  .union([z.string(), z.number()])
  .pipe(z.coerce.number<string | number>().positive())
  .nullable()
  .catch(null);

const SECOND_MS = 1000;

const liveRoom = z
  .object({ name: z.string(), creation_time_ms: positive, creation_time: positive })
  .transform(({ name, creation_time_ms: ms, creation_time: s }): LiveRoom => {
    const at = ms ?? (s === null ? null : s * SECOND_MS);
    return { name, createdAt: at === null ? null : new Date(at) };
  })
  .nullable()
  .catch(null);

/** The rooms of a ListRooms answer; anything malformed is left out. */
export const liveRooms = (answer: { rooms: readonly unknown[] }): LiveRoom[] =>
  answer.rooms.map((room) => liveRoom.parse(room)).filter((room) => room !== null);
