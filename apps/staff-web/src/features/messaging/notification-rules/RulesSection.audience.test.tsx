import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { findRow, renderRules } from './testing/rules-test-kit';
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
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: ['settings.read'], can: () => true }),
}));

const a = t.notificationCatalogue.audience;
const tab = (label: string) => screen.getByRole('tab', { name: new RegExp(label) });

afterEach(() => apiFetch.mockReset());

describe('«الإشعارات» first audience', () => {
  it('starts on guardians when none is given', async () => {
    renderRules({ read: apiFetch });
    await findRow('lesson_reminder');
    expect(tab(a.guardian).getAttribute('aria-selected')).toBe('true');
  });

  it('starts on the given audience, then the tabs switch locally', async () => {
    renderRules({ read: apiFetch, audience: 'teacher' });
    await findRow('teacher_lesson_reminder');
    expect(tab(a.teacher).getAttribute('aria-selected')).toBe('true');
    expect(tab(a.guardian).getAttribute('aria-selected')).toBe('false');
    fireEvent.click(tab(a.lead));
    expect(tab(a.lead).getAttribute('aria-selected')).toBe('true');
    expect(tab(a.teacher).getAttribute('aria-selected')).toBe('false');
  });
});
