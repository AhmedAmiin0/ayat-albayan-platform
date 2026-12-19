import { END_SIGN, knobOffset, slideAnswers, travelOf } from '../join-slider.helpers';

const rtl = { sign: END_SIGN.rtl, travel: 264 };
const ltr = { sign: END_SIGN.ltr, travel: 264 };

test('the end is leftward in RTL and rightward in LTR', () => {
  expect([END_SIGN.rtl, END_SIGN.ltr]).toEqual([-1, 1]);
});

test('the knob travels the track less itself, the padding and the edge', () => {
  expect(travelOf(342)).toBe(264);
  expect(travelOf(40)).toBe(0);
});

test('the knob follows the finger toward the end only, never past the track', () => {
  expect(knobOffset(-100, rtl)).toBe(-100);
  expect(knobOffset(-400, rtl)).toBe(-264);
  expect(Object.is(knobOffset(50, rtl), 0)).toBe(true);
  expect(knobOffset(100, ltr)).toBe(100);
  expect(Object.is(knobOffset(-50, ltr), 0)).toBe(true);
});

test('letting go past 80 % of the travel answers; short of it, or backwards, does not', () => {
  expect(slideAnswers(-212, rtl)).toBe(true);
  expect(slideAnswers(-211, rtl)).toBe(false);
  expect(slideAnswers(264, rtl)).toBe(false);
  expect(slideAnswers(212, ltr)).toBe(true);
  expect(slideAnswers(-212, ltr)).toBe(false);
});

test('before the track is measured, a long swipe still answers and a nudge does not', () => {
  const unmeasured = { sign: END_SIGN.rtl, travel: 0 };
  expect(slideAnswers(-60, unmeasured)).toBe(false);
  expect(slideAnswers(-160, unmeasured)).toBe(true);
});
