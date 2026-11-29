import type { LineCheckView } from '@ab/shared';
import { fireEvent, screen, within } from '@testing-library/react';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { LinesCard } from '@/features/messaging/messaging/lines/LinesCard/LinesCard';
import { mockCall } from '@ab/testing/mock-call';

export const mockApi = mockCall();

export const s = t.templates.settings.lines;
export const app = (id: string | null, uri: string | null = null) => ({
  id,
  name: `app-${id ?? 'x'}`,
  override_callback_uri: uri,
});
export const view = (patch: Partial<LineCheckView> = {}): LineCheckView => ({
  line: 'notifications',
  configured: true,
  phone_number_id: '1111',
  waba_id: '2222',
  app_id: 'ours',
  display_phone_number: '+1 555-000-1111',
  verified_name: 'Ayat',
  quality_rating: 'GREEN',
  status: 'CONNECTED',
  name_status: 'APPROVED',
  code_verification_status: 'NOT_VERIFIED',
  subscribed_apps: [app('ours')],
  errors: [],
  checked_at: '2026-10-10T08:00:00Z',
  provider: 'meta',
  gaps: [],
  duplicate_chat_phone: false,
  ...patch,
});
export const row = (line: 'notifications' | 'chat') => {
  const el = screen.getAllByTestId('line-row').find((r) => r.getAttribute('data-line') === line);
  if (!el) throw new Error(`no row ${line}`);
  return within(el);
};
export const toneOf = (el: HTMLElement) => el.closest('[data-tone]')?.getAttribute('data-tone');

export async function checkWith(result: LineCheckView[]) {
  mockApi.onWrite(() => result);
  renderWithClient(<LinesCard />);
  fireEvent.click(screen.getByRole('button', { name: s.check }));
  await screen.findAllByText(new RegExp(s.checkedAt.replace('{time}', '')));
}

export const NULLS = {
  phone_number_id: null,
  waba_id: null,
  app_id: null,
  display_phone_number: null,
  verified_name: null,
  quality_rating: null,
  status: null,
  name_status: null,
  code_verification_status: null,
  subscribed_apps: null,
};
