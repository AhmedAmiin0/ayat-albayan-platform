import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TemplateStatus } from '@ab/catalog';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import { JOUD, lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { ApiError, t } from '@ab/web-kit';
import { SendLinkButton } from './SendLinkButton';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

function open(l: ReturnType<typeof lesson>, status: TemplateStatus = 'approved') {
  mockApi.onRead(() => [template({ key: 'lesson_join_link', status })]);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SendLinkButton lesson={l} />
    </QueryClientProvider>,
  );
}

describe('SendLinkButton «أرسل رابط الحلقة»', () => {
  afterEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('is not offered on a cancelled lesson', () => {
    open(lesson({ status: 'cancelled_by_admin' }));
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('is disabled with the reason while WhatsApp has not approved the template', async () => {
    open(lesson({ status: 'confirmed', students: [SUHAILA] }), 'pending');
    expect(
      await screen.findByText(new RegExp(t.classroom.error.template_not_approved)),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: t.classroom.sendLink })).toHaveProperty(
      'disabled',
      true,
    );
    expect(
      screen.getByRole('link', { name: t.feedback.templateSettings }).getAttribute('href'),
    ).toBe('/admin/settings/communications?tab=templates');
  });

  it('posts the student, then reads «أُرسل الرابط»', async () => {
    mockApi.onWrite(() => ({ expires_at: 'x', replayed: false, message_status: 'queued' }));
    open(lesson({ id: 'l-7', status: 'confirmed', students: [SUHAILA] }));
    const button = await screen.findByRole('button', { name: t.classroom.sendLink });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    expect((await screen.findAllByText(t.classroom.linkSent)).length).toBeGreaterThan(0);
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/lessons/l-7/join-link',
      body: { studentId: 's-1' },
    });
  });

  it('a replay reads «اتبعت قبل كده»', async () => {
    mockApi.onWrite(() => ({ expires_at: 'x', replayed: true, message_status: 'sent' }));
    open(lesson({ status: 'confirmed', students: [SUHAILA] }));
    const button = await screen.findByRole('button', { name: t.classroom.sendLink });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    expect((await screen.findAllByText(t.classroom.linkResent)).length).toBeGreaterThan(0);
  });

  it('a group lesson gets one named button per student', async () => {
    open(lesson({ status: 'confirmed', students: [SUHAILA, JOUD] }));
    const name = (n: string) =>
      `${t.classroom.sendLink} ${t.classroom.sendLinkTo.replace('{name}', n)}`;
    expect(await screen.findByRole('button', { name: name('جود') })).toBeTruthy();
    expect(screen.getByRole('button', { name: name('سهيلة') })).toBeTruthy();
  });

  it.each(['template_not_approved', 'lesson_on_meet'] as const)('words a 409 %s', async (code) => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code })));
    open(lesson({ status: 'confirmed', students: [SUHAILA] }));
    const button = await screen.findByRole('button', { name: t.classroom.sendLink });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    expect((await screen.findByRole('alert')).textContent).toContain(t.classroom.error[code]);
  });

  it('after a lesson_on_meet refusal says which link to send and stays off', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'lesson_on_meet' })));
    open(lesson({ status: 'confirmed', students: [SUHAILA] }));
    const button = await screen.findByRole('button', { name: t.classroom.sendLink });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    expect((await screen.findByRole('alert')).textContent).toContain('Meet');
    expect(button).toHaveProperty('disabled', true);
  });

  it('after any other refusal can be pressed again', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'template_not_approved' })));
    open(lesson({ status: 'confirmed', students: [SUHAILA] }));
    const button = await screen.findByRole('button', { name: t.classroom.sendLink });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    await screen.findByRole('alert');
    expect(button).toHaveProperty('disabled', false);
  });
});
