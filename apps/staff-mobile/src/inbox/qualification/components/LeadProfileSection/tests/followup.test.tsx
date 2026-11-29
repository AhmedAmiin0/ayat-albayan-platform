import { lessonWhenText } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { huda } from '@/inbox/shared/fixtures';
import { deviceTimeZone } from '@/inbox/messages/hooks/message-text';
import { answer, hudaProfile, hudaRow } from '@/inbox/qualification/lib/fixtures';
import { LeadProfileSection } from '@/inbox/qualification/components/LeadProfileSection/LeadProfileSection';
import type { LeadListItem } from '@ab/shared';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const f = t.followUps;

function serve(row: LeadListItem) {
  mockApi.onRead(byPath(answer(row)));
  return renderWithQuery(<LeadProfileSection lead={huda} />);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

test('when the next follow-up is due, in the device zone, and how many of the settings’ went out', async () => {
  await serve(hudaProfile);
  const when = lessonWhenText(new Date('2026-10-04T14:00:00Z'), deviceTimeZone());
  expect(await screen.findByText(f.next.replace('{time}', when))).toBeTruthy();
  expect(await screen.findByText(f.stage.replace('{n}', '1').replace('{total}', '3'))).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/settings' });
});

test('«أوقف المتابعة» pauses at once: PATCH follow-up, then the answer shows it paused', async () => {
  mockApi.onWrite(() =>
    hudaRow({ follow_up_paused: true, follow_up_paused_by: 'admin', next_follow_up_at: null }),
  );
  await serve(hudaProfile);
  await screen.findByDisplayValue('سهيلة');
  await fireEvent.press(screen.getByRole('button', { name: f.pause }));
  expect(mockApi.writes()).toContainEqual({
    method: 'PATCH',
    path: '/leads/a1/follow-up',
    body: { paused: true },
  });
  expect(await screen.findByText(f.paused)).toBeTruthy();
  expect(screen.getByRole('button', { name: f.resume })).toBeTruthy();
  expect(screen.getByText(t.inbox.followUpSaved)).toBeTruthy();
});

test('paused by the admin: «استأنف المتابعة» resumes without asking', async () => {
  mockApi.onWrite(() => hudaRow());
  await serve({ ...hudaProfile, follow_up_paused: true, follow_up_paused_by: 'admin' });
  expect(await screen.findByText(f.paused)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: f.resume }));
  expect(mockApi.writes()).toContainEqual({
    method: 'PATCH',
    path: '/leads/a1/follow-up',
    body: { paused: false },
  });
  expect(screen.queryByText(f.resumeLeadConfirm)).toBeNull();
  expect(await screen.findByRole('button', { name: f.pause })).toBeTruthy();
});

test('the lead sent «وقف» themselves: resuming asks first; «إلغاء» sends nothing', async () => {
  await serve({ ...hudaProfile, follow_up_paused: true, follow_up_paused_by: 'lead' });
  expect(await screen.findByText(f.pausedByLead)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: f.resume }));
  expect(screen.getByText(f.resumeLeadConfirm)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(screen.queryByText(f.resumeLeadConfirm)).toBeNull();
  expect(mockApi.writes()).toHaveLength(0);

  mockApi.onWrite(() => hudaRow());
  await fireEvent.press(screen.getByRole('button', { name: f.resume }));
  await fireEvent.press(screen.getByRole('button', { name: f.resumeLeadYes }));
  expect(mockApi.writes()).toContainEqual({
    method: 'PATCH',
    path: '/leads/a1/follow-up',
    body: { paused: false },
  });
  await waitFor(() => expect(screen.queryByText(f.resumeLeadConfirm)).toBeNull());
  // The pause button arrives with the refreshed profile, a render after the dialog closes.
  expect(await screen.findByRole('button', { name: f.pause })).toBeTruthy();
});

test('a refused pause says so under the button and changes nothing', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('500')));
  await serve(hudaProfile);
  await screen.findByDisplayValue('سهيلة');
  await fireEvent.press(screen.getByRole('button', { name: f.pause }));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(screen.getByRole('button', { name: f.pause })).toBeTruthy();
});
