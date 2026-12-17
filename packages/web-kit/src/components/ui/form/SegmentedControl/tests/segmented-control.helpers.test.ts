import { describe, expect, it } from 'vitest';
import {
  isShortened,
  textOf,
} from '@ab/web-kit/components/ui/form/SegmentedControl/segmented-control.helpers';
import type { SegmentOption } from '@ab/web-kit/components/ui/form/SegmentedControl';

const plain: SegmentOption<string> = { value: 'a', label: 'Alpha' };
const short: SegmentOption<string> = { value: 'b', label: 'Beta', short: 'B' };
const icon: SegmentOption<string> = { value: 'c', label: 'Gamma', icon: 'sun' };

describe('isShortened', () => {
  it('shortens a compact segment that has an icon or a short text', () => {
    expect(isShortened(short, 'compact')).toBe(true);
    expect(isShortened(icon, 'compact')).toBe(true);
  });

  it('keeps the full label when regular or when there is nothing shorter', () => {
    expect(isShortened(short, 'regular')).toBe(false);
    expect(isShortened(plain, 'compact')).toBe(false);
  });
});

describe('textOf', () => {
  it('shows the short text only on a compact segment', () => {
    expect(textOf(short, 'compact')).toBe('B');
    expect(textOf(short, 'regular')).toBe('Beta');
    expect(textOf(plain, 'compact')).toBe('Alpha');
  });
});
