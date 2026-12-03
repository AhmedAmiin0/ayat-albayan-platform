import { describe, expect, it } from 'vitest';
import { avatarFrame, labelOf } from '@ab/web-kit/components/ui/display/Avatar/avatar-frame';

describe('avatarFrame', () => {
  it('defaults to the md size and keeps the caller classes last', () => {
    const frame = avatarFrame({ name: 'x', className: 'ms-2' });
    expect(frame).toContain('size-9');
    expect(frame).toContain('rounded-full');
    expect(frame.endsWith('ms-2')).toBe(true);
  });

  it('sets the display face from lg up', () => {
    expect(avatarFrame({ name: 'x', size: 'sm' })).toContain('font-sans');
    expect(avatarFrame({ name: 'x', size: 'xl' })).toContain('font-display');
  });
});

describe('labelOf', () => {
  it('is empty when decorative, else alt, else the name', () => {
    expect(labelOf({ name: 'n', alt: 'a', decorative: true })).toBe('');
    expect(labelOf({ name: 'n', alt: 'a' })).toBe('a');
    expect(labelOf({ name: 'n' })).toBe('n');
    expect(labelOf({ name: 'n', alt: '' })).toBe('');
  });
});
