import { decodeAsk, encodeAsk } from '../share-request.codec';

const bytes = (text: string) => new TextEncoder().encode(text);

test('a screen request and a deny go out as the web room sends them', () => {
  expect(new TextDecoder().decode(encodeAsk({ t: 'request', what: 'screen' }))).toBe(
    '{"t":"request","what":"screen"}',
  );
  const deny = { t: 'deny', who: 'guest-0a1b', what: 'screen' } as const;
  expect(decodeAsk(encodeAsk(deny))).toEqual(deny);
});

test('an older web client’s request without a kind reads as a screen request', () => {
  expect(decodeAsk(bytes('{"t":"request"}'))).toEqual({ t: 'request', what: 'screen' });
});

test('junk, an unknown kind, a deny naming nobody and oversized bytes are dropped', () => {
  expect(decodeAsk(bytes('{oops'))).toBeNull();
  expect(decodeAsk(bytes('{"t":"request","what":"mic"}'))).toBeNull();
  expect(decodeAsk(bytes('{"t":"deny","what":"screen"}'))).toBeNull();
  expect(decodeAsk(bytes(`{"t":"deny","who":"${'x'.repeat(300)}"}`))).toBeNull();
});
