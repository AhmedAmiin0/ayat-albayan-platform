import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TemplateStatus } from '@ab/catalog';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import { JOUD, lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { ApiError, t } from '@ab/web-kit';
import { FeedbackRequestButton } from './FeedbackRequestButton';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const tpl = (status: TemplateStatus) => [template({ key: 'lesson_feedback_request', status })];

function open(l: ReturnType<typeof lesson>, status: TemplateStatus = 'approved') {
  mockApi.onRead(() => tpl(status));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FeedbackRequestButton lesson={l} />
    </QueryClientProvider>,
  );
}

const SENT = {
  requested_at: '2026-10-03T09:00:00+00:00',
  expires_at: '2026-10-10T09:00:00+00:00',
  replayed: false,
  message_status: 'queued',
};

describe('FeedbackRequestButton «أرسل طلب الرأي»', () => {
  afterEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('is not offered before the lesson took place', () => {
    open(lesson({ status: 'scheduled' }));
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('is disabled, with the reason, while WhatsApp has not approved the template', async () => {
    open(lesson({ status: 'completed' }), 'pending');
    expect(await screen.findByText(t.feedback.templateNotApproved)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.feedback.sendRequest })).toHaveProperty(
      'disabled',
      true,
    );
    expect(
      screen.getByRole('link', { name: t.feedback.templateSettings }).getAttribute('href'),
    ).toBe('/admin/settings/communications?tab=templates');
  });

  it('posts the student to the lesson and then reads «اتبعت»', async () => {
    mockApi.onWrite(() => SENT);
    open(lesson({ id: 'l-7', status: 'completed', students: [SUHAILA] }));
    const button = await screen.findByRole('button', { name: t.feedback.sendRequest });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    expect(await screen.findByRole('button', { name: t.feedback.requestSent })).toHaveProperty(
      'disabled',
      true,
    );
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/lessons/l-7/feedback-request',
      body: {
        studentId: 's-1',
      },
    });
  });

  it('a group lesson gets one button per student, named', async () => {
    open(lesson({ status: 'late', students: [SUHAILA, JOUD] }));
    expect(
      await screen.findByRole('button', { name: t.feedback.requestFor.replace('{name}', 'جود') }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: t.feedback.requestFor.replace('{name}', 'سهيلة') }),
    ).toBeTruthy();
  });

  it('a student who was absent or excused is not offered, the sibling who came is', async () => {
    open(
      lesson({
        status: 'completed',
        students: [
          { ...SUHAILA, attendance: 'absent' },
          { ...JOUD, attendance: 'on_time' },
        ],
      }),
    );
    expect(
      await screen.findByRole('button', { name: t.feedback.requestFor.replace('{name}', 'جود') }),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: t.feedback.requestFor.replace('{name}', 'سهيلة') }),
    ).toBeNull();
  });

  it('words a refusal because the template is not approved (409)', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'template_not_approved' })));
    open(lesson({ status: 'completed', students: [SUHAILA] }));
    const button = await screen.findByRole('button', { name: t.feedback.sendRequest });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    expect((await screen.findAllByText(t.feedback.templateNotApproved)).length).toBeGreaterThan(0);
  });
});
