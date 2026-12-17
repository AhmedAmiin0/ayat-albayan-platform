import { MUSHAF_MESSAGE_MAX_BYTES, type MushafMessage } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { aMushafState } from '../../testing/mushaf-state.builder';
import { syncMessages } from '../../model';
import { decodeMushaf, encodeMushaf } from '../mushaf-codec';

const LARGEST: MushafMessage[] = [
  { t: 'open', on: true, p: 604 },
  { t: 'goto', p: 604 },
  { t: 'follow', on: false },
  { t: 'mark', w: '2:282:128', k: 'tajweed' },
  { t: 'unmark', w: '2:282:128' },
  { t: 'shade', a: '2:286', on: false },
  { t: 'point', w: '2:282:128' },
  { t: 'point', w: null },
  { t: 'perm', student: false },
  { t: 'sync-request' },
];
const text = (s: string) => new TextEncoder().encode(s);

describe('mushaf codec', () => {
  it.each(LARGEST)('encodes %j within the live budget and back', (msg) => {
    const bytes = encodeMushaf(msg);
    expect(bytes?.length).toBeLessThanOrEqual(MUSHAF_MESSAGE_MAX_BYTES);
    expect(bytes && decodeMushaf(bytes)).toEqual(msg);
  });

  it('round-trips a sync chunk', () => {
    const [chunk] = syncMessages(aMushafState().marked('1:1:1', 'note').build());
    const bytes = chunk && encodeMushaf(chunk);
    expect(bytes && decodeMushaf(bytes)).toEqual(chunk);
  });

  it('drops broken JSON, unknown kinds, extra fields and claimed senders', () => {
    expect(decodeMushaf(text('{"t":"mark"'))).toBeNull();
    expect(decodeMushaf(text('{"t":"erase"}'))).toBeNull();
    expect(decodeMushaf(text('{"t":"mark","w":"1:1:1","k":"note","from":"teacher"}'))).toBeNull();
    expect(decodeMushaf(text('{"t":"goto","p":605}'))).toBeNull();
  });

  it('drops an oversized live packet and anything over the sync budget', () => {
    const padded = `{"t":"goto","p":1${' '.repeat(MUSHAF_MESSAGE_MAX_BYTES)}}`;
    expect(decodeMushaf(text(padded))).toBeNull();
    expect(decodeMushaf(new Uint8Array(20_000))).toBeNull();
  });

  it('refuses to encode a sync over its budget', () => {
    const m = Array.from({ length: 900 }, (): [string, 'note'] => ['2:255:1', 'note']);
    const huge: MushafMessage = {
      t: 'sync',
      first: true,
      on: true,
      p: 1,
      f: false,
      st: false,
      m,
      sh: [],
    };
    expect(encodeMushaf(huge)).toBeNull();
  });
});
