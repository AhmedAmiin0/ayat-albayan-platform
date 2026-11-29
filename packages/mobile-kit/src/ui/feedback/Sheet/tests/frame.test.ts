import { space } from '../../../../theme';
import { hasHalfStop, materialFrameOf, snapPointsOf } from '../sheet-frame';

const PHONE = { width: 400, height: 800 };
const TABLET = { width: 900, height: 1200 };
const PADDING = {
  paddingTop: space[2],
  paddingBottom: space[6],
  paddingHorizontal: space[4],
  gap: space[3],
};
const FIT = { size: 'fit', still: false } as const;
const LARGE = { size: 'large', still: false } as const;

test('only a large sheet stops at half height, and never under Reduce Motion', () => {
  expect(hasHalfStop('large', false)).toBe(true);
  expect(hasHalfStop('large', true)).toBe(false);
  expect(hasHalfStop('fit', false)).toBe(false);
  expect(hasHalfStop('fit', true)).toBe(false);
});

test('the universal sheet reads the same stops as snap points', () => {
  expect(snapPointsOf('fit', false)).toBeUndefined();
  expect(snapPointsOf('fit', true)).toBeUndefined();
  expect(snapPointsOf('large', false)).toEqual(['half', 'full']);
  expect(snapPointsOf('large', true)).toEqual(['full']);
});

test('fit on a phone: the root is only the width and the cap, and skips the half stop', () => {
  const frame = materialFrameOf(FIT, PHONE);
  expect(frame.host).toEqual({ position: 'absolute', width: 400 });
  expect(frame.fit).toBe(true);
  expect(frame.skipHalf).toBe(true);
  expect(frame.root).toEqual({ width: 400, maxHeight: 600 });
});

test('fit: the padding sits on an inner view that shrinks under the cap', () => {
  expect(materialFrameOf(FIT, PHONE).inner).toEqual({ ...PADDING, flexShrink: 1 });
});

test('fit: the rows scroll unless the owner brings its own list', () => {
  expect(materialFrameOf(FIT, PHONE).scroll).toBe(true);
  expect(materialFrameOf({ ...FIT, scroll: true }, PHONE).scroll).toBe(true);
  expect(materialFrameOf({ ...FIT, scroll: false }, PHONE).scroll).toBe(false);
});

test("a window wider than Material's sheet: the host and the root stop at 640", () => {
  const frame = materialFrameOf(FIT, TABLET);
  expect(frame.host).toEqual({ position: 'absolute', width: 640 });
  expect(frame.root).toEqual({ width: 640, maxHeight: 900 });
});

test('large: the padded root fills the sheet, which stops at half and then full', () => {
  const frame = materialFrameOf(LARGE, PHONE);
  expect(frame.fit).toBe(false);
  expect(frame.skipHalf).toBe(false);
  expect(frame.root).toEqual({ ...PADDING, flexGrow: 1, height: 0 });
  expect(frame.inner).toBeUndefined();
});

test('large: the rows scroll only when the owner asks', () => {
  expect(materialFrameOf(LARGE, PHONE).scroll).toBe(false);
  expect(materialFrameOf({ ...LARGE, scroll: true }, PHONE).scroll).toBe(true);
});

test('large under Reduce Motion: straight to full', () => {
  expect(materialFrameOf({ ...LARGE, still: true }, PHONE).skipHalf).toBe(true);
});
