import { describe, expect, it } from 'vitest';
import { readEnvelope, writeEnvelope } from '@ab/web-kit/classroom/room/agora/wire/envelope';

const payload = new Uint8Array([1, 2, 3]);

describe('topic, addressees and payload in one body', () => {
  it('reads back what it wrote, in any language', () => {
    const letter = { topic: 'اللوح', to: ['guest-1', 'admin-2'], payload };
    expect(readEnvelope(writeEnvelope(letter))).toEqual(letter);
  });

  it('keeps an empty payload and no addressee', () => {
    const letter = { topic: 'board', to: [], payload: new Uint8Array() };
    expect(readEnvelope(writeEnvelope(letter))).toEqual(letter);
  });

  it('refuses a name its length byte cannot say', () => {
    expect(() => writeEnvelope({ topic: 'x'.repeat(256), to: [], payload })).toThrow(
      'name_too_long',
    );
  });

  it.each([
    ['nothing', []],
    ['a topic cut short', [5, 97, 98]],
    ['no addressee count', [1, 97]],
    ['an addressee cut short', [1, 97, 1, 9, 98]],
    ['bytes that are not text', [2, 0xff, 0xfe, 0]],
    ['no topic', [0, 0, 1]],
  ])('reads %s as nothing', (_name, body) => {
    expect(readEnvelope(new Uint8Array(body))).toBeNull();
  });
});
