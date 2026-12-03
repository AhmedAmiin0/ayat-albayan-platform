import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { ProfileUnavailable } from '@/features/people/students/profile/StudentProfilePage/ProfileUnavailable';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const missing = () => new ApiError(404, { code: 'not_found', message: 'gone' });

describe('ProfileUnavailable (UX-R2-77)', () => {
  it('shows a busy skeleton, not a bare paragraph, while the file loads', () => {
    render(<ProfileUnavailable error={null} onRetry={vi.fn()} />);
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.textContent).toContain(t.common.loading);
  });

  it('says not found on a 404 and links back to the students list', () => {
    render(<ProfileUnavailable error={missing()} onRetry={vi.fn()} />);
    expect(screen.getByRole('heading', { name: t.common.notFound })).toBeTruthy();
    const back = screen.getByRole('link', { name: t.peopleEdit.backToStudents });
    expect(back.getAttribute('href')).toBe('/admin/students');
    expect(screen.queryByRole('button', { name: t.common.retry })).toBeNull();
  });

  it('offers a retry for any other failure', () => {
    const onRetry = vi.fn();
    render(<ProfileUnavailable error={new Error('offline')} onRetry={onRetry} />);
    expect(screen.getByText(t.common.loadFailed)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.common.retry }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
