import { z } from 'zod';
import type { Frame, WireMessage } from './wire.types';

const VERSION = 1;
const DEFLATED = 1;
/** version u8, flags u8, message id u32, part u16, parts u16. */
const HEADER = 10;

/** Agora refuses a stream message over 1 KB. */
export const PACKET_MAX = 1024;
const BODY_MAX = PACKET_MAX - HEADER;
const PARTS_MAX = Math.floor((1024 * 1024) / BODY_MAX);

/** The longest message a receiver would hold (1 MB in all, for one sender). */
export const MESSAGE_MAX = PARTS_MAX * BODY_MAX;

const headerSchema = z
  .object({
    version: z.literal(VERSION),
    flags: z.number(),
    id: z.number(),
    part: z.number(),
    parts: z.number().min(1).max(PARTS_MAX),
  })
  .refine(({ part, parts }) => part < parts);

/** The packets of one message, in order. */
export function framesOf({ id, deflated, body }: WireMessage & { id: number }): Uint8Array[] {
  if (body.length > MESSAGE_MAX) throw new Error('message_too_long');
  const parts = Math.max(1, Math.ceil(body.length / BODY_MAX));
  return Array.from({ length: parts }, (_x, part) => {
    const chunk = body.subarray(part * BODY_MAX, (part + 1) * BODY_MAX);
    const packet = new Uint8Array(HEADER + chunk.length);
    const view = new DataView(packet.buffer);
    view.setUint8(0, VERSION);
    view.setUint8(1, deflated ? DEFLATED : 0);
    view.setUint32(2, id);
    view.setUint16(6, part);
    view.setUint16(8, parts);
    packet.set(chunk, HEADER);
    return packet;
  });
}

/** Null when the bytes are not a packet of ours, or not one this version can read. */
export function readFrame(packet: Uint8Array): Frame | null {
  if (packet.length < HEADER) return null;
  const view = new DataView(packet.buffer, packet.byteOffset, packet.byteLength);
  const header = headerSchema.safeParse({
    version: view.getUint8(0),
    flags: view.getUint8(1),
    id: view.getUint32(2),
    part: view.getUint16(6),
    parts: view.getUint16(8),
  });
  if (!header.success) return null;
  const { flags, id, part, parts } = header.data;
  // A copy: the SDK may use its buffer again before the other parts are here.
  return { id, part, parts, deflated: (flags & DEFLATED) !== 0, body: packet.slice(HEADER) };
}
