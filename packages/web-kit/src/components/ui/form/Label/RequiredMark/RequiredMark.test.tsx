import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RequiredMark } from '@ab/web-kit/components/ui/form/Label';

describe('RequiredMark', () => {
  it('draws the « *» hidden from assistive tech', () => {
    const { container } = render(<RequiredMark />);
    const mark = container.querySelector('span');
    expect(mark?.getAttribute('aria-hidden')).toBe('true');
    expect(mark?.textContent).toBe(' *');
  });
});
