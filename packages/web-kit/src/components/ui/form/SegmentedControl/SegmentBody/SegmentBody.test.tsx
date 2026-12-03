import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { SegmentOption } from '@ab/web-kit/components/ui/form/SegmentedControl';
import { SegmentBody } from '@ab/web-kit/components/ui/form/SegmentedControl/SegmentBody';

const option: SegmentOption<string> = { value: 'a', label: 'Alpha', icon: 'sun' };

describe('SegmentBody', () => {
  it('draws the icon instead of the text on a compact segment', () => {
    const { container } = render(<SegmentBody option={option} size="compact" />);
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.textContent).toBe('');
  });

  it('shows the label on a regular segment, even with an icon', () => {
    const { container } = render(<SegmentBody option={option} size="regular" />);
    expect(container.querySelector('svg')).toBeNull();
    expect(container.textContent).toBe('Alpha');
  });
});
