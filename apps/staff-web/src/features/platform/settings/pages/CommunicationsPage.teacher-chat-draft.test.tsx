import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderCommunications } from './communications-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const tabs = t.settingsPages.communicationsTabs;
const modes = t.teacherChatAdmin.modes;
const VIEW = { mode: 'app', number_id: null, ref_ready: true, numbers: [] };
const ME = {
  id: 'u1',
  email: null,
  role: 'admin',
  permissions: ['settings.read', 'settings.write'],
};

afterEach(() => apiFetch.mockReset());

describe('«التواصل» keeps the teacher chat choice across tabs', () => {
  it('an unsaved mode survives a tab switch and is named by the leave guard', async () => {
    const guard = vi.fn((names: readonly string[]) => (
      <output data-testid="guard">{names.join('|')}</output>
    ));
    renderCommunications({
      read: apiFetch,
      tab: 'teacher-chat',
      renderGuard: guard,
      routes: [
        ['/auth/me', ME],
        ['/admin/teacher-chat', VIEW],
      ],
    });
    const names = () => screen.getByTestId('guard').textContent;
    const whatsapp = () => screen.findByRole<HTMLInputElement>('radio', { name: modes.whatsapp });
    fireEvent.click(await whatsapp());
    expect(names()).toBe(tabs.teacherChat);
    fireEvent.click(screen.getByRole('tab', { name: tabs.overview }));
    expect(names()).toBe(tabs.teacherChat);
    fireEvent.click(screen.getByRole('tab', { name: tabs.teacherChat }));
    expect((await whatsapp()).checked).toBe(true);
  });
});
