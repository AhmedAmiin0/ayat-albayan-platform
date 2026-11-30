import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { MeetingsScreen } from '@/meetings/screens/MeetingsScreen/MeetingsScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useSegments: () => ['(tabs)'],
}));
const mockApi = mockCall();
mockApi.onRead(byPath((...args: unknown[]) => mockApiFetch(...args)));
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...args)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const I = t.meetingInvites;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('an instant meeting can invite too: a team member found by search', async () => {
  const staff = {
    kind: 'staff',
    id: '7b0c5f1e-1111-4a1a-8a1a-000000000001',
    name: 'أبرار',
    role: 'teacher',
  };
  const student = {
    kind: 'student',
    id: '7b0c5f1e-2222-4a1a-8a1a-000000000002',
    name: 'يوسف',
    code: 'AB-0182',
  };
  const answerFor = (path: string) =>
    [
      { hit: path.startsWith('/meetings/invitee-options'), answer: [staff, student] },
      { hit: path === '/meetings', answer: [] },
    ].find((r) => r.hit)?.answer ?? {};
  mockApiFetch.mockImplementation(async (path: string) => answerFor(path));
  mockApiSend.mockResolvedValue({
    id: 'm9',
    url: 'https://app/m/new',
    invitees: [],
    replayed: false,
  });
  // Full-access staff (staff-me.ts): this mock serves no /auth/me.
  await renderWithQuery(<MeetingsScreen />);
  await screen.findByText(t.meetings.internal.empty);
  await press(t.meetings.new);
  await press(I.addInvitees);
  expect(screen.queryByRole('button', { name: 'يوسف · AB-0182' })).toBeNull(); // the team segment
  await screen.findByRole('button', { name: 'أبرار' });
  await press('أبرار');
  const chip = screen.getByRole('button', { name: I.removeInvitee.replace('{name}', 'أبرار') });
  expect(within(chip).getByText('أبرار')).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: I.tabs.students }));
  expect(await screen.findByRole('button', { name: 'يوسف · AB-0182' })).toBeTruthy();
  await press(t.meetings.internal.create);
  await waitFor(() =>
    expect(mockApiSend).toHaveBeenCalledWith('POST', '/meetings', {
      invitees: [{ kind: 'staff', profileId: staff.id }],
      clientRequestId: expect.any(String),
    }),
  );
  expect(await screen.findByRole('button', { name: t.meetings.internal.enter })).toBeTruthy();
});
