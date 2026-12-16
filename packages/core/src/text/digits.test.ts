import { describe, expect, it } from 'vitest';
import { asciiDigits, indicDigits } from './digits';

describe('asciiDigits', () => {
  it('folds Arabic-Indic digits', () => {
    expect(asciiDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
  });

  it('folds Persian digits', () => {
    expect(asciiDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789');
  });

  it('keeps every other character, spaces and separators included', () => {
    expect(asciiDigits(' +٩٦٦ 5x٫,۱ ')).toBe(' +966 5x٫,1 ');
  });

  it('leaves Western digits and empty text as they are', () => {
    expect(asciiDigits('2026')).toBe('2026');
    expect(asciiDigits('')).toBe('');
  });
});

describe('indicDigits', () => {
  it('writes a number in Arabic-Indic digits', () => {
    expect(indicDigits(604)).toBe('٦٠٤');
    expect(indicDigits(0)).toBe('٠');
  });

  it('turns only the Western digits of a text', () => {
    expect(indicDigits('2:255 x')).toBe('٢:٢٥٥ x');
  });

  it('is the inverse of asciiDigits', () => {
    expect(asciiDigits(indicDigits('0123456789'))).toBe('0123456789');
  });
});
