import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { CardLoadState } from '@/features/teaching/course-actions/card/CardLoadState';

describe('CardLoadState (UX-R2-30)', () => {
  it('shows a busy skeleton while the card loads', () => {
    render(<CardLoadState state="loading" onRetry={vi.fn()} />);
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');
  });

  it('a failed card says so with a retry instead of reading as «no package»', () => {
    const onRetry = vi.fn();
    render(<CardLoadState state="error" onRetry={onRetry} />);
    expect(screen.getByText(t.common.loadFailed)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.common.retry }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('shows nothing once the card is read', () => {
    const { container } = render(<CardLoadState state="data" onRetry={vi.fn()} />);
    expect(container.childElementCount).toBe(0);
  });
});
