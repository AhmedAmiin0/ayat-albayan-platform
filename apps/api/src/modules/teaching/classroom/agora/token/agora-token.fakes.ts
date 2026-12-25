// Reads a minted token back byte by byte, without the library that wrote it (test-only).
import { createHmac } from 'node:crypto';
import { inflateSync } from 'node:zlib';

const VERSION = '007';

interface TokenRead {
  appId: string;
  issuedAt: number;
  seconds: number;
  room: string;
  uid: string;
  /** Privilege number (1 join, 2 audio, 3 video, 4 data) to its life in seconds. */
  privileges: Record<number, number>;
  signed: boolean;
}

/** Little-endian fields in the order Token007 packs them. */
function readerOf(bytes: Buffer) {
  let at = 0;
  const skip = (n: number): number => (at += n) - n;
  const u16 = (): number => bytes.readUInt16LE(skip(2));
  const u32 = (): number => bytes.readUInt32LE(skip(4));
  const chunk = (): Buffer => {
    const size = u16();
    const from = skip(size);
    return bytes.subarray(from, from + size);
  };
  return { u16, u32, chunk, rest: () => bytes.subarray(at) };
}

const le32 = (n: number): Buffer => {
  const out = Buffer.alloc(4);
  out.writeUInt32LE(n);
  return out;
};
const hmac = (key: Buffer, data: Buffer | string): Buffer =>
  createHmac('sha256', key).update(data).digest();

export function readAgoraToken(token: string, certificate: string): TokenRead {
  if (!token.startsWith(VERSION)) throw new Error('not a Token007');
  const outer = readerOf(inflateSync(Buffer.from(token.slice(VERSION.length), 'base64')));
  const signature = outer.chunk();
  const signing = outer.rest();
  const appId = outer.chunk().toString();
  const [issuedAt, seconds, salt] = [outer.u32(), outer.u32(), outer.u32()];
  const [services, type, count] = [outer.u16(), outer.u16(), outer.u16()];
  if (services !== 1 || type !== 1) throw new Error('not one RTC service');
  const privileges = Object.fromEntries(
    Array.from({ length: count }, () => [outer.u16(), outer.u32()]),
  );
  const [room, uid] = [outer.chunk().toString(), outer.chunk().toString()];
  const key = hmac(le32(salt), hmac(le32(issuedAt), certificate));
  const signed = hmac(key, signing).equals(signature);
  return { appId, issuedAt, seconds, room, uid, privileges, signed };
}
