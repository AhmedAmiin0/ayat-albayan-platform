import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fillsCentred, seenOf } from './seen.ts';
import type { Picture } from './upright-camera.schemas.ts';

type At = [x: number, y: number, w: number, h: number];
const at = (...[x, y, w, h]: At) => ({ x, y, w, h });
const picture = (change: Partial<Picture>): Picture => ({
  tile: at(0, 0, 96, 128),
  video: at(0, 0, 96, 128),
  source: { w: 720, h: 1280 },
  fit: 'cover',
  mirrored: false,
  over: [],
  ...change,
});
const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 0.001, `${a} is not ${b}`);

test('a picture that fills its tile is cut as much above as below', () => {
  const seen = seenOf(picture({}));
  near(seen.above, 0.125);
  near(seen.below, 0.125);
  near(seen.face, 1);
  assert.ok(fillsCentred(picture({})));
});

test('a picture taller than its tile starts at the top and loses its bottom', () => {
  const low = picture({ tile: at(0, 0, 128, 72), video: at(0, 0, 128, 228) });
  assert.equal(seenOf(low).above, 0);
  assert.ok(seenOf(low).below > 0.6);
  assert.ok(seenOf(low).face < 0.1);
  assert.equal(fillsCentred(low), false);
});

test('a button painted over the face is not a seen face', () => {
  near(seenOf(picture({ over: [at(0, 0, 96, 128)] })).face, 0);
  near(seenOf(picture({ over: [at(0, 108, 96, 20)] })).face, 1);
});
