import { toBase64 } from './base64';

const bytes = (text: string) => new TextEncoder().encode(text).buffer;
const decoded = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

test('the bytes as base64, Arabic UTF-8 included', () => {
  expect(toBase64(bytes('Name,Phone\n'))).toBe('TmFtZSxQaG9uZQo=');
  expect(toBase64(bytes('أم يوسف'))).toBe('2KPZhSDZitmI2LPZgQ==');
});

test('an empty file is the empty string', () => {
  expect(toBase64(new ArrayBuffer(0))).toBe('');
});

test('a file past one slice is encoded whole', () => {
  const big = new Uint8Array(0x8000 * 2 + 7).map((_, i) => i % 251);
  expect(decoded(toBase64(big.buffer))).toEqual(big);
});
