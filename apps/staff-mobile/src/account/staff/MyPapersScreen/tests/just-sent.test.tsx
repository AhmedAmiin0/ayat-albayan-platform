import type { PickedFile, SignedUploadSpec } from '@ab/client-core';
import type { StaffPapers } from '@ab/shared';
import { aPaper } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { MyPapersScreen } from '@/account/staff';
import { IDENTITY, myPapers, RESIDENCE } from '@/account/staff/testing/papers.fixture';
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
const PDF: PickedFile = {
  name: 'scan.pdf',
  mime: 'application/pdf',
  size: 7,
  body: new ArrayBuffer(7),
};
const ARRIVED = aPaper().waiting().own().build();
const bothMissing = () => myPapers([], [IDENTITY.id, RESIDENCE.id]);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
/** The row that asks for a kind; a row of a paper held says more than the kind's name. */
const askedFor = ({ name_ar }: typeof IDENTITY) => screen.queryByRole('button', { name: name_ar });

const pickScan = async () => {
  await press(M.sources.document);
  await screen.findByText(M.picked.replace('{name}', 'scan.pdf'));
};

/** The identity arrived while the list read after it is still on its way: the test answers it. */
async function identityArrived(before = bothMissing(), opener = IDENTITY.name_ar) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: true, hr_staff_file_enabled: true });
  mockApi.answer('GET', PATH, before);
  await renderWithQuery(<MyPapersScreen home="/more/account" />, client);
  await fireEvent.press(await screen.findByRole('button', { name: opener }));
  await pickScan();
  let list = { answer: (_: StaffPapers): void => undefined, fail: (_: Error): void => undefined };
  const read = new Promise((resolve, reject) => {
    list = { answer: resolve, fail: reject };
  });
  mockApi.answer('GET', PATH, read);
  await press(M.send);
  await screen.findByText(M.sent);
  await waitFor(() => expect(client.isFetching()).toBe(1));
  const ended = async (end: () => void) => {
    await act(async () => end());
    await waitFor(() => expect(client.isFetching()).toBe(0));
  };
  return {
    answer: (papers: StaffPapers) => ended(() => list.answer(papers)),
    fail: (error: Error) => ended(() => list.fail(error)),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.answer('POST', `${PATH}/upload-url`, SLOT);
  mockApi.answer('POST', PATH, ARRIVED);
  jest.mocked(pickFile).mockResolvedValue(PDF);
});

test('a kind just sent is not asked for again while the list is still being read', async () => {
  await identityArrived();
  expect(askedFor(IDENTITY)).toBeNull();
  expect(askedFor(RESIDENCE)).toBeTruthy();
  expect(screen.getByText(t.hr.papers.states.waiting)).toBeTruthy();
});

test('a kind the fresh list still misses is asked for again', async () => {
  const list = await identityArrived();
  await list.answer(bothMissing());
  expect(await screen.findByRole('button', { name: IDENTITY.name_ar })).toBeTruthy();
  expect(askedFor(RESIDENCE)).toBeTruthy();
});

test('a list that could not be read asks for nothing twice: the paper did arrive', async () => {
  const list = await identityArrived();
  await list.fail(new TypeError('Network request failed'));
  expect(askedFor(IDENTITY)).toBeNull();
  expect(screen.getByText(M.sent)).toBeTruthy();
});

test('a paper the list has already, as after a live read, stands there once', async () => {
  await identityArrived(myPapers([ARRIVED]), M.add);
  expect(screen.getAllByText(t.hr.papers.states.waiting)).toHaveLength(1);
});

test('the general button may send the same kind at once, as a second page', async () => {
  await identityArrived();
  await press(M.add);
  await fireEvent.press(screen.getByRole('radio', { name: IDENTITY.name_ar }));
  await pickScan();
  await press(M.send);
  await waitFor(() => expect(mockApi.writes()).toHaveLength(4));
  await screen.findByText(M.sent);
  const sent = mockApi.writes().filter(({ path }) => path === PATH);
  expect(sent.map(({ body }) => body)).toEqual([
    { kind_id: IDENTITY.id, path: SLOT.path },
    { kind_id: IDENTITY.id, path: SLOT.path },
  ]);
});
