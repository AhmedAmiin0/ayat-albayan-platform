import { ApiError, type PickedFile, type SignedUploadSpec } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { aPaper } from '@ab/shared/testing';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { MyPapersScreen } from '@/account/staff';
import { myPapers } from '@/account/staff/testing/papers.fixture';
import { pickFile } from '@/core/lib/receipts/pick-file';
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
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const waiting = () => aPaper().waiting().own().build();

async function openForm() {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: true, hr_staff_file_enabled: true });
  mockApi.answer('GET', PATH, myPapers([]));
  await renderWithQuery(<MyPapersScreen home="/more/account" />, client);
  await fireEvent.press(await screen.findByRole('button', { name: M.add }));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.answer('POST', `${PATH}/upload-url`, SLOT);
  mockApi.answer('POST', PATH, waiting());
  pick.mockResolvedValue(PDF);
});

test.each([
  [{ ...PDF, mime: 'image/gif' }, t.hr.papers.errors.paper_type],
  [{ ...PDF, size: 11 * 1024 * 1024 }, t.hr.papers.errors.paper_too_large],
])('a file the office cannot take is refused here: nothing is sent', async (file, words) => {
  pick.mockResolvedValue(file);
  await openForm();
  await press(M.sources.gallery);
  expect(await screen.findByText(words)).toBeTruthy();
  expect(screen.getByRole('button', { name: M.send })).toBeDisabled();
  expect(mockApi.writes()).toHaveLength(0);
});

test('backing out of a picker keeps the file chosen before', async () => {
  await openForm();
  await press(M.sources.document);
  await screen.findByText(M.picked.replace('{name}', 'scan.pdf'));
  pick.mockResolvedValue(null);
  await press(M.sources.gallery);
  expect(screen.getByText(M.picked.replace('{name}', 'scan.pdf'))).toBeTruthy();
});

test('a file the phone cannot read says so', async () => {
  pick.mockRejectedValue(new Error('unreadable'));
  await openForm();
  await press(M.sources.document);
  expect(await screen.findByText(M.readFailed)).toBeTruthy();
});

test('a refusal keeps the file for another try', async () => {
  const kindOff = new ApiError(409, { code: 'paper_kind_off' });
  mockApi.answer('POST', PATH, Promise.reject(kindOff));
  await openForm();
  await press(M.sources.document);
  await screen.findByText(M.picked.replace('{name}', 'scan.pdf'));
  await press(M.send);
  expect(await screen.findByText(t.hr.papers.errors.paper_kind_off)).toBeTruthy();
  mockApi.answer('POST', PATH, waiting());
  await press(M.send);
  expect(await screen.findByText(M.sent)).toBeTruthy();
});

test('offline before the answer: it asks to look first, and reads the list again', async () => {
  mockApi.answer('POST', PATH, Promise.reject(new TypeError('Network request failed')));
  await openForm();
  await press(M.sources.document);
  await screen.findByText(M.picked.replace('{name}', 'scan.pdf'));
  const before = mockApi.reads().length;
  await press(M.send);
  expect(await screen.findByText(M.offline)).toBeTruthy();
  expect(mockApi.reads().length).toBeGreaterThan(before);
});
