import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ListSkeleton } from './ListSkeleton';

describe('ListSkeleton', () => {
  it('announces loading as a busy status and still says the words', () => {
    render(<ListSkeleton />);
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText(t.common.loading)).toBeTruthy();
  });

  it('draws the asked number of rows', () => {
    const { container } = render(<ListSkeleton rows={6} label="x" />);
    expect(container.querySelectorAll('[role=status] > span[aria-hidden]')).toHaveLength(6);
  });
});
