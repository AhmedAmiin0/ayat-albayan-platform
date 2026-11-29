import { ApiError } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { msg, showBubble } from './bubble.testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const a = t.studentChannel.actions;
const pick = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name: a.menu }));
  fireEvent.click(screen.getByRole('button', { name }));
};

describe('channel bubble edit / delete calls', () => {
  afterEach(() => mockApi.reset('write'));

  it('«احفظ» PATCHes the trimmed text to the message', async () => {
    mockApi.onWrite(() => ({}));
    showBubble(msg(1));
    pick(a.edit);
    fireEvent.change(screen.getByLabelText(a.editTitle), { target: { value: '  بعد غد  ' } });
    fireEvent.click(screen.getByRole('button', { name: a.save }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'PATCH',
        path: '/teachers/me/channels/s1/messages/m1',
        body: {
          body: 'بعد غد',
        },
      }),
    );
  });

  it('«حذف للجميع» asks first, then DELETEs; the admin route for moderation', async () => {
    mockApi.onWrite(() => ({}));
    showBubble(msg(1, { mine: false }), 'admin');
    pick(a.deleteForAll);
    expect(screen.getByText(a.moderateBody)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: a.deleteConfirm }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'DELETE',
        path: '/students/s1/channel/messages/m1',
        body: undefined,
      }),
    );
  });

  it("the sender's confirm says it goes for everyone; a refusal is shown in words", async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(403, { code: 'delete_window_closed' })));
    showBubble(msg(1), 'portal');
    pick(a.deleteForAll);
    expect(screen.getByText(a.deleteBody)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: a.deleteConfirm }));
    expect(await screen.findByText(a.errors.delete_window_closed)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'DELETE',
      path: '/portal/students/s1/channel/messages/m1',
      body: undefined,
    });
  });
});
