import type { PickedFile, SignedUploadSpec } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { aPaper } from '@ab/shared/testing';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { MyPapersScreen } from '@/account/staff';
import { IDENTITY, myPapers, RESIDENCE } from '@/account/staff/testing/papers.fixture';
import { pickFile } from '@/core/lib/receipts/pick-file';
import { pickDay } from '@/test/pickers/native-picker';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
}));
jest.mock('@/core/lib/receipts/pick-file', () => ({
  PICK_SOURCES: ['gallery', 'camera', 'document'],
  pickFile: jest.fn(),
}));
jest.mock('@/core/lib/http/upload-slot', () => ({
  signedUpload: jest.fn(async ({ sign }: SignedUploadSpec) => (await sign()).path),
}));

const M = t.hr.phone.papers;
const PATH = '/hr/me/papers';
const SLOT = { bucket: 'b', path: 'staff/p.pdf', token: 'k', signed_url: 'https://files.test/u' };
const pick = jest.mocked(pickFile);
const PDF: PickedFile = {
  name: 'scan.pdf',
  mime: 'application/pdf',
  size: 7,
  body: new ArrayBuffer(7),
};
const FILE = M.picked.replace('{name}', 'scan.pdf');
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const waiting = () => aPaper().waiting().own().build();

/** The identity on its way, and what the test answers it with. */
async function sendIdentity() {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: true, hr_staff_file_enabled: true });
  mockApi.answer('GET', PATH, myPapers([], [IDENTITY.id, RESIDENCE.id]));
  let settle = { arrive: (): void => undefined, fail: (_error: Error): void => undefined };
  const answer = new Promise((resolve, reject) => {
    settle = { arrive: () => resolve(waiting()), fail: reject };
  });
  mockApi.answer('POST', PATH, answer);
  await renderWithQuery(<MyPapersScreen home="/more/account" />, client);
  await fireEvent.press(await screen.findByRole('button', { name: IDENTITY.name_ar }));
  await press(M.sources.document);
  await screen.findByText(FILE);
  await press(M.send);
  await screen.findByRole('button', { name: M.sending });
  return settle;
}

const isKind = (name: string) => screen.getByRole('radio', { name, checked: true });

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.answer('POST', `${PATH}/upload-url`, SLOT);
  pick.mockResolvedValue(PDF);
});

test('another kind pressed meanwhile changes nothing, and the failure of the first is said', async () => {
  const { fail } = await sendIdentity();
  await press(RESIDENCE.name_ar);
  await fireEvent.press(screen.getByRole('radio', { name: RESIDENCE.name_ar }));
  expect(isKind(IDENTITY.name_ar)).toBeTruthy();
  expect(screen.getByRole('button', { name: M.sending })).toBeDisabled();
  await act(async () => fail(new TypeError('Network request failed')));
  expect(await screen.findByText(M.offline)).toBeTruthy();
  expect(screen.getByText(FILE)).toBeTruthy();
  expect(screen.getByRole('button', { name: M.send })).toBeEnabled();
});

test('the last day cannot change under a paper on its way', async () => {
  const { fail } = await sendIdentity();
  await pickDay('paper-until', '2030-05-20');
  expect(screen.getByTestId('paper-until')).toHaveTextContent(t.lessonTimes.pickDate);
  await act(async () => fail(new TypeError('Network request failed')));
  await screen.findByText(M.offline);
  await pickDay('paper-until', '2030-05-20');
  expect(screen.getByTestId('paper-until')).not.toHaveTextContent(t.lessonTimes.pickDate);
});

test('once it arrived the next kind opens a form of its own', async () => {
  const { arrive } = await sendIdentity();
  await act(async () => arrive());
  expect(await screen.findByText(M.sent)).toBeTruthy();
  await press(RESIDENCE.name_ar);
  expect(isKind(RESIDENCE.name_ar)).toBeTruthy();
  expect(screen.getByRole('button', { name: M.send })).toBeDisabled();
  expect(screen.queryByText(FILE)).toBeNull();
  expect(screen.queryByText(M.sent)).toBeNull();
});

test('after a failure another kind may be opened, without the failure of the first', async () => {
  const { fail } = await sendIdentity();
  await act(async () => fail(new TypeError('Network request failed')));
  await screen.findByText(M.offline);
  await press(RESIDENCE.name_ar);
  expect(isKind(RESIDENCE.name_ar)).toBeTruthy();
  expect(screen.queryByText(M.offline)).toBeNull();
});

test('back does not leave while a paper is on its way; once its failure is said it does', async () => {
  const { fail } = await sendIdentity();
  // The list is slow to come again: only the answer counts.
  mockApi.answer('GET', PATH, new Promise(() => undefined));
  await press(t.common.back);
  expect(router.replace).not.toHaveBeenCalled();
  await act(async () => fail(new TypeError('Network request failed')));
  expect(await screen.findByText(M.offline)).toBeTruthy();
  await press(t.common.back);
  expect(router.replace).toHaveBeenCalledWith('/more/account');
});

test('back works again as soon as the paper arrived', async () => {
  const { arrive } = await sendIdentity();
  mockApi.answer('GET', PATH, new Promise(() => undefined));
  await act(async () => arrive());
  expect(await screen.findByText(M.sent)).toBeTruthy();
  await press(t.common.back);
  expect(router.replace).toHaveBeenCalledWith('/more/account');
});
