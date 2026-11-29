import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { CourseCardPanel } from './CourseCardPanel';

vi.mock('@/features/people/auth', async (orig) => ({
  ...(await orig<object>()),
  usePermissions: () => ({ permissions: [], can: () => false }),
}));
const apiFetch = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({ ...(await orig<object>()), apiFetch }));

const CARD = { subscriptionId: null, package: null, course: null, upcoming: [] };

function serve(cardRead: () => Promise<unknown>) {
  apiFetch.mockReset().mockImplementation(async (at: unknown) => {
    const path = String(at);
    const pause = path.endsWith('/course-pause') ? { open: null, history: [] } : [];
    return path.endsWith('/course-card') ? cardRead() : pause;
  });
}

describe('CourseCardPanel load states (UX-R2-30)', () => {
  it('shows a busy skeleton while the card loads', () => {
    serve(() => new Promise(() => undefined));
    renderWithClient(<CourseCardPanel studentId="s1" />);
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');
  });

  it('a failed card says so with a retry instead of reading as «no package»', async () => {
    let failed = false;
    serve(async () => {
      const first = !failed;
      failed = true;
      return first ? Promise.reject(new Error('offline')) : CARD;
    });
    renderWithClient(<CourseCardPanel studentId="s1" />);
    const retry = await screen.findByRole('button', { name: t.common.retry }, { timeout: 3000 });
    expect(screen.getByText(t.common.loadFailed)).toBeTruthy();
    fireEvent.click(retry);
    await waitFor(() => expect(screen.queryByText(t.common.loadFailed)).toBeNull());
    expect(screen.getByRole('heading', { name: t.courseCard.title })).toBeTruthy();
  });
});
