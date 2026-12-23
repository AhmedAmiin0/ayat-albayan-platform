import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { mockCall } from '@ab/testing/mock-call';
import { CardLessonDrawer } from './CardLessonDrawer';

const LESSON = { id: 'l1', startsAt: '2026-12-01T14:00:00Z', status: 'confirmed' as const };
const mockApi = mockCall();
mockApi.onRead(() => Promise.resolve([{ id: 'l1' }]));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@/features/teaching/schedule', async (orig) => ({
  ...(await orig<object>()),
  LessonDrawer: ({ onDone }: { onDone: (m: string) => void }) => (
    <button type="button" onClick={() => onDone('cancelled')}>
      write
    </button>
  ),
}));

describe('CardLessonDrawer', () => {
  it('a cancel or move from the drawer refreshes the student’s card, then says what it did', async () => {
    const onDone = vi.fn();
    const client = renderWithClient(
      <CardLessonDrawer studentId="s1" lesson={LESSON} onClose={vi.fn()} onDone={onDone} />,
    );
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    fireEvent.click(await screen.findByRole('button', { name: 'write' }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['course-actions', 's1'] });
    expect(onDone).toHaveBeenCalledWith('cancelled');
  });
});
