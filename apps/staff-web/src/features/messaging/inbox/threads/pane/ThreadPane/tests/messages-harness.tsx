import { screen, within } from '@testing-library/react';
import type { Mock } from 'vitest';
import { SETTINGS } from '@/test/settings-fixture';
import { detail, lead, PHONE, template } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadPane';
import { THREAD } from './messages-fixture';

export function renderThread(apiFetch: Mock) {
  routeFetch(apiFetch, [
    ['/threads/%2B966501234567', detail(THREAD)],
    ['/messaging/templates', [template({ key: 'renewal_due', status: 'pending' })]],
    ['/settings', SETTINGS],
    ['/leads?', { items: [lead()], total: 1, page: 1, pageSize: 5 }],
  ]);
  renderWithClient(<ThreadPane phone={PHONE} listSearch={{ page: 1 }} />);
}

export const bubble = (text: string) => {
  const el = screen.getByText(text).closest('article');
  if (!el) throw new Error(`no bubble for ${text}`);
  return within(el);
};
