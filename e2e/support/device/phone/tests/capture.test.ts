import assert from 'node:assert/strict';
import { test } from 'node:test';
import { litShare, litShares, secureWindows } from '../capture.ts';

/** A raw screencap: 16-byte header (width, height, format, colour space), then RGBA rows. */
function raw(width: number, height: number, lit: (x: number, y: number) => boolean): Buffer {
  const header = Buffer.alloc(16);
  header.writeUInt32LE(width, 0);
  header.writeUInt32LE(height, 4);
  header.writeUInt32LE(1, 8);
  const body = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4;
      body.fill(lit(x, y) ? 200 : 0, at, at + 3);
      body[at + 3] = 255;
    }
  return Buffer.concat([header, body]);
}

test('a black frame has no lit pixel', () => {
  assert.deepEqual(litShare(raw(10, 20, () => false)), { whole: 0, app: 0 });
});

test('a lit status bar counts for the whole frame, not for the app area', () => {
  const share = litShare(raw(10, 100, (_x, y) => y < 3));
  assert.equal(share.whole, 0.03);
  assert.equal(share.app, 0);
});

test('a lit app area is seen', () => {
  assert.equal(litShare(raw(10, 100, (_x, y) => y === 50)).app > 0, true);
});

test('a 12-byte header (older screencap) is read too', () => {
  const frame = raw(4, 4, () => true);
  assert.equal(litShare(frame.subarray(4)).whole, 1);
});

const DUMP = `
  Window #3 Window{a1 u0 com.ayatalbayan.family/com.ayatalbayan.family.MainActivity}:
    mAttrs={(0,0)(fillxfill) ty=BASE_APPLICATION fmt=TRANSPARENT
      fl=LAYOUT_IN_SCREEN HARDWARE_ACCELERATED SECURE
  Window #2 Window{b2 u0 com.ayatalbayan.family}:
    mAttrs={(0,0)(fillxfill) ty=APPLICATION fmt=TRANSLUCENT
      fl=DIM_BEHIND HARDWARE_ACCELERATED
  Window #1 Window{c3 u0 com.android.systemui}:
    mAttrs={(0,0)(fillxfill) ty=STATUS_BAR fl=NOT_FOCUSABLE
`;

test('every window of the package is listed with its SECURE flag', () => {
  assert.deepEqual(secureWindows(DUMP, 'com.ayatalbayan.family'), [
    { window: 'a1 u0 com.ayatalbayan.family/com.ayatalbayan.family.MainActivity', secure: true },
    { window: 'b2 u0 com.ayatalbayan.family', secure: false },
  ]);
});

test('another package has no windows here', () => {
  assert.deepEqual(secureWindows(DUMP, 'com.ayatalbayan.admin'), []);
});

test('each frame of a decoded video is measured on its own', () => {
  const black = Buffer.alloc(2 * 20 * 4);
  const lit = Buffer.alloc(2 * 20 * 4, 255);
  const shares = litShares(Buffer.concat([black, lit]), { width: 2, height: 20 });
  assert.deepEqual(shares, [
    { whole: 0, app: 0 },
    { whole: 1, app: 1 },
  ]);
});

test('an empty frame (screencap refused by a secure window) counts as black', () => {
  assert.deepEqual(litShare(Buffer.alloc(0)), { whole: 0, app: 0 });
  assert.deepEqual(litShare(Buffer.alloc(8)), { whole: 0, app: 0 });
});
