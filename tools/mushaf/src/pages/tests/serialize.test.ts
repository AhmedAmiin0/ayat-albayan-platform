import { describe, expect, it } from 'vitest';
import { pageJson, setHash } from '../index.ts';

describe('pageJson', () => {
  it('writes minified JSON in one key order however the page was built', () => {
    const page = {
      c: 'credit',
      b: [
        { w: ['x'], a: 2, s: 1, t: 'ayah' as const },
        { text: 'b', t: 'basmala' as const },
      ],
      p: 1,
      v: 1 as const,
    };
    expect(pageJson(page)).toBe(
      '{"v":1,"p":1,"b":[{"t":"ayah","s":1,"a":2,"w":["x"]},{"t":"basmala","text":"b"}],"c":"credit"}',
    );
  });

  it('keeps every field of the page', () => {
    const page = { v: 1 as const, p: 3, b: [{ t: 'surah' as const, s: 2 }] };
    expect(JSON.parse(pageJson(page))).toEqual(page);
  });
});

describe('setHash', () => {
  const bytes = (s: string): Uint8Array => new TextEncoder().encode(s);

  it('is the first 10 hex of sha256 over the pages in order, then the fonts', () => {
    expect(setHash([bytes('a'), bytes('b')], [bytes('c')])).toBe('ba7816bf8f');
    expect(setHash([bytes('a')], [bytes('b'), bytes('c')])).toBe('ba7816bf8f');
  });

  it('changes with page order', () => {
    expect(setHash([bytes('b'), bytes('a')], [bytes('c')])).not.toBe('ba7816bf8f');
  });

  it('changes when the phone copy of the font changes', () => {
    expect(setHash([bytes('a')], [bytes('b'), bytes('d')])).not.toBe('ba7816bf8f');
  });
});
