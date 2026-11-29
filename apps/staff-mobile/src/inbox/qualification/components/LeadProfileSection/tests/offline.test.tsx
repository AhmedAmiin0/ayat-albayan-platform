import { parseResponse } from '@ab/client-core';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { lessonWhenText } from '@ab/shared';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { huda } from '@/inbox/shared/fixtures';
import { deviceTimeZone } from '@/inbox/messages/hooks/message-text';
import { answer, hudaProfile, noNetwork } from '@/inbox/qualification/lib/fixtures';
import { LeadProfileSection } from '@/inbox/qualification/components/LeadProfileSection/LeadProfileSection';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall({ parse: parseResponse });
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

let online = true;
beforeEach(() => {
  jest.clearAllMocks();
  online = true;
  mockApiFetch.mockImplementation((path: string) =>
    online ? answer(hudaProfile)(path) : Promise.reject(noNetwork()),
  );
});

const offlineLine = t.leads.mobile.offline;

test('no answer: says so once; the cached answers stay readable; no save, no pause', async () => {
  online = false;
  await renderWithQuery(<LeadProfileSection lead={hudaProfile} />);
  expect(await screen.findByText(offlineLine)).toBeTruthy();
  expect(screen.getAllByText(offlineLine)).toHaveLength(1);
  expect(screen.getByDisplayValue('سهيلة')).toBeTruthy();
  const when = lessonWhenText(new Date('2026-10-04T14:00:00Z'), deviceTimeZone());
  expect(screen.getByText(t.followUps.next.replace('{time}', when))).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.common.save })).toBeNull();
  expect(screen.queryByRole('button', { name: t.followUps.pause })).toBeNull();
  expect(mockApiSend).not.toHaveBeenCalled();
});

test('«حاول مرة أخرى» gets an answer: the line goes and saving and pausing are back', async () => {
  online = false;
  await renderWithQuery(<LeadProfileSection lead={huda} />);
  await screen.findByText(offlineLine);
  online = true;
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByRole('button', { name: t.common.save })).toBeTruthy();
  expect(screen.getByRole('button', { name: t.followUps.pause })).toBeTruthy();
  expect(screen.queryByText(offlineLine)).toBeNull();
  // The fresh row replaced the cached one, which had no answers yet.
  expect(screen.getByDisplayValue('سهيلة')).toBeTruthy();
});

test('a save that gets no answer says offline and keeps the edit; a refused one, the generic line', async () => {
  await renderWithQuery(<LeadProfileSection lead={huda} />);
  await screen.findByDisplayValue('سهيلة');
  await fireEvent.changeText(screen.getByLabelText(t.leads.goal), 'ختم جزء عم');
  mockApiSend.mockRejectedValueOnce(noNetwork());
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  expect(await screen.findByText(offlineLine)).toBeTruthy();
  expect(screen.getByDisplayValue('ختم جزء عم')).toBeTruthy();

  mockApiSend.mockRejectedValueOnce(new ApiError(500));
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(mockApiSend).toHaveBeenCalledTimes(2);
  expect(mockApiSend).toHaveBeenLastCalledWith('PATCH', '/leads/a1/qualification', {
    goal: 'ختم جزء عم',
  });
});

test('a fresh row outside its schema is not taken: the cached one stays, not offline', async () => {
  mockApiFetch.mockImplementation(answer({ ...hudaProfile, follow_up_stage: 1.5 }));
  await renderWithQuery(<LeadProfileSection lead={huda} />);
  const leadsRead = expect.stringMatching(/^\/leads\?/);
  await waitFor(() => expect(mockApiFetch).toHaveBeenCalledWith(leadsRead));
  await act(async () => undefined);
  expect(screen.queryByDisplayValue('سهيلة')).toBeNull();
  expect(screen.queryByText(offlineLine)).toBeNull();
});
