import { describe, expect, it } from 'vitest';
import { framesOf, MESSAGE_MAX, readFrame } from '@ab/web-kit/classroom/room/agora/wire/frame';
import type { Frame } from '@ab/web-kit/classroom/room/agora/wire/wire.types';
import { createInbox, HALF_KEPT_MS } from '@ab/web-kit/classroom/room/agora/wire/inbox';

const body = (length: number, fill: number) => new Uint8Array(length).fill(fill);
const partsOf = (id: number, content: Uint8Array) =>
  framesOf({ id, deflated: false, body: content }).flatMap((f) => readFrame(f) ?? []);

/** The first and the last part of a message of two. */
function twoParts(id: number, fill: number): [Frame, Frame] {
  const [first, last] = partsOf(id, body(1500, fill));
  if (!first || !last) throw new Error('two parts expected');
  return [first, last];
}

function inboxAt() {
  const time = { now: 0 };
  const inbox = createInbox(() => time.now);
  const takeAll = (uid: number, frames: ReturnType<typeof partsOf>) =>
    frames.map((f) => inbox.take(uid, f)).filter((m) => m !== null);
  return { time, inbox, takeAll };
}

describe('putting the parts of a message together', () => {
  it('hands over a one-packet message at once', () => {
    const { takeAll } = inboxAt();
    expect(takeAll(1, partsOf(1, body(5, 3)))).toEqual([{ deflated: false, body: body(5, 3) }]);
  });

  it('waits for every part, in whatever order they come', () => {
    const { inbox } = inboxAt();
    const content = Uint8Array.from({ length: 2500 }, (_x, i) => i % 256);
    const [a, b, c] = partsOf(1, content);
    if (!a || !b || !c) throw new Error('three parts expected');
    expect([inbox.take(1, c), inbox.take(1, a), inbox.take(1, a)]).toEqual([null, null, null]);
    expect(inbox.take(1, b)).toEqual({ deflated: false, body: content });
  });

  it('keeps two senders apart when their parts come interleaved under one id', () => {
    const { inbox } = inboxAt();
    const [a1, a2] = twoParts(9, 1);
    const [b1, b2] = twoParts(9, 2);
    expect([inbox.take(1, a1), inbox.take(2, b1)]).toEqual([null, null]);
    expect(inbox.take(1, a2)?.body).toEqual(body(1500, 1));
    expect(inbox.take(2, b2)?.body).toEqual(body(1500, 2));
  });
});

describe('a message whose rest never comes', () => {
  it('is forgotten 20 s after its last part', () => {
    const { time, inbox } = inboxAt();
    const [a, b] = twoParts(1, 1);
    inbox.take(1, a);
    time.now = HALF_KEPT_MS + 1;
    expect(inbox.take(1, b)).toBeNull();
    expect(inbox.take(1, a)?.body).toEqual(body(1500, 1));
  });

  it('lives as long as its parts keep coming: a whole board takes longer than 20 s', () => {
    const { time, inbox } = inboxAt();
    const parts = partsOf(1, body(4000, 1));
    const got = parts.map((part) => {
      time.now += HALF_KEPT_MS - 1;
      return inbox.take(1, part);
    });
    expect(got.at(-1)?.body).toHaveLength(4000);
  });

  it('is dropped once its sender holds more than 1 MB, and the others finish', () => {
    const { inbox, takeAll } = inboxAt();
    const first = partsOf(1, body(MESSAGE_MAX - 5000, 1));
    const second = partsOf(2, body(8000, 2));
    takeAll(1, first.slice(0, -1));
    expect(takeAll(1, second)).toEqual([]);
    expect(takeAll(5, partsOf(2, body(8000, 3)))).toHaveLength(1);
    const last = first.at(-1);
    expect(last && inbox.take(1, last)?.body.length).toBe(MESSAGE_MAX - 5000);
  });

  it('goes with its sender', () => {
    const { inbox } = inboxAt();
    const [a, b] = twoParts(1, 1);
    inbox.take(1, a);
    inbox.forget(1);
    expect(inbox.take(1, b)).toBeNull();
  });
});
