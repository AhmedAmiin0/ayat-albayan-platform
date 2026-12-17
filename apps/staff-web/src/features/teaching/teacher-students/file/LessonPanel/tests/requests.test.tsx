import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LESSON, NEXT, STUDENT, showPanel } from './lesson-panel.testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  useNavigate: () => vi.fn(),
}));

const w = t.teacherLessonPanel;
const cards = t.studentChannel.cards;
const REQ = 'e1111111-1111-4111-8111-111111111111';
const student = { id: STUDENT, code: 'AB-0183', name: 'سهيلة', tz: 'Asia/Riyadh' };
const proposal = (requested_by: 'family' | 'teacher') => ({
  ...{ id: REQ, proposed_starts_at: '2026-12-19T15:00:00.000Z', note: 'سفر', requested_by },
  created_at: '2026-12-17T10:00:00.000Z',
});
const asked = (by: 'family' | 'teacher') =>
  lesson({
    id: LESSON,
    starts_at: NEXT.starts_at,
    students: [{ ...student, attendance: null, chargeable: true, seq: null }],
    pending_proposal: proposal(by),
  });
const title = new RegExp(w.request.replace('{time}', '.+'), 'u');
const box = () => screen.findByRole('region', { name: title });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('a family reschedule request in the teacher student file (WhatsApp mode)', () => {
  afterEach(() => mockApi.reset());

  it('shows the request with the proposed time and the family note', async () => {
    showPanel(mockApi, { next: NEXT, lessons: [asked('family')] });
    const request = await box();
    expect(request.textContent).toContain(w.requestNote.replace('{note}', 'سفر'));
    expect(request.textContent).toMatch(/6:00|٦:٠٠/);
  });

  it('accept asks once, then answers through her own route', async () => {
    mockApi.onWrite(async () => asked('family'));
    showPanel(mockApi, { next: NEXT, lessons: [asked('family')] });
    await box();
    press(cards.accept);
    press(cards.accept);
    await vi.waitFor(() =>
      expect(mockApi.writes().map((x) => x.path)).toEqual([`/teachers/me/requests/${REQ}/accept`]),
    );
    expect(await screen.findByText(w.answered)).toBeTruthy();
  });

  it('decline sends the optional note to the family', async () => {
    mockApi.onWrite(async () => asked('family'));
    showPanel(mockApi, { next: NEXT, lessons: [asked('family')] });
    await box();
    press(cards.decline);
    fireEvent.change(screen.getByLabelText(cards.declineNote), { target: { value: 'مشغولة' } });
    press(cards.declineSend);
    await vi.waitFor(() =>
      expect(mockApi.writes()[0]).toMatchObject({
        path: `/teachers/me/requests/${REQ}/decline`,
        body: { note: 'مشغولة' },
      }),
    );
  });

  it('her own proposal is not a family request: no answers here', async () => {
    showPanel(mockApi, { next: NEXT, lessons: [asked('teacher')] });
    await screen.findByRole('group', { name: w.actions });
    await vi.waitFor(() =>
      expect(mockApi.reads().map((r) => r.path.split('?')[0])).toContain('/teachers/me/lessons'),
    );
    expect(screen.queryByRole('button', { name: cards.accept })).toBeNull();
  });
});
