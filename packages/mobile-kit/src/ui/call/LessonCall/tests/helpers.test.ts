import { callScreenSize } from '@ab/catalog';
import { archFit, callTexts } from '../lesson-call.helpers';
import { aLessonCall } from './lesson-call.fixture';

const letterOf = (callerName: string) => callTexts(aLessonCall({ callerName })).letter;

test.each([
  ['أ. خالد', 'خ'],
  ['أ/مريم', 'م'],
  ['د. سارة', 'س'],
  ['الشيخ أحمد', 'أ'],
  ['الشيخة فاطمة', 'ف'],
  ['أستاذة هند', 'ه'],
  ['محمد', 'م'],
  ['Yusuf', 'Y'],
])('the avatar letter of «%s» is «%s»: a title before the name is skipped', (name, letter) => {
  expect(letterOf(name)).toBe(letter);
});

test('a name that is only a title keeps its own first letter; a name never loses a letter', () => {
  expect(letterOf('أستاذ')).toBe('أ');
  expect(letterOf('الشيخون')).toBe('ا');
  expect(letterOf('أحمد')).toBe('أ');
});

const { arch, fit, preview } = callScreenSize;

test('the board height and taller keep the arch whole; it never grows', () => {
  expect(archFit(preview.height, 1)).toBe(1);
  expect(archFit(2000, 1)).toBe(1);
});

test('a 640 pt screen scales the arch to what is left after the rest of the board', () => {
  expect(archFit(640, 1)).toBeCloseTo((640 - fit.rest) / arch.height);
  expect(archFit(640, 1)).toBeLessThan(1);
});

test('larger text leaves less room for the arch, and the floor keeps it legible', () => {
  expect(archFit(700, 1.3)).toBeLessThan(archFit(700, 1));
  expect(archFit(568, 1)).toBe(fit.floor);
  expect(archFit(640, 1.3)).toBe(fit.floor);
});
