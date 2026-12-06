import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('is a hidden shimmering bar', () => {
    const { container } = render(<Skeleton className="w-1/2" />);
    const bar = container.firstElementChild;
    expect(bar?.getAttribute('aria-hidden')).toBe('true');
    expect(bar?.className).toContain('animate-shimmer');
    expect(bar?.className).toContain('w-1/2');
  });
});
