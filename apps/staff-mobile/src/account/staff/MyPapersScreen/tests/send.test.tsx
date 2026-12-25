import {
  currentServerNow,
  type PickedFile,
  type SignedUploadSpec,
  viewerTz,
} from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { aPaper } from '@ab/shared/testing';
import { localDateIn } from '@ab/time';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { ScrollView } from 'react-native';
import { t } from '@ab/mobile-kit';
import { MyPapersScreen } from '@/account/staff';
import { IDENTITY, myPapers, RESIDENCE } from '@/account/staff/testing/papers.fixture';
import { pickFile } from '@/core/lib/receipts/pick-file';
import { dayOf, dialogProps, pickDay } from '@/test/pickers/native-picker';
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
const toTop = jest.spyOn(ScrollView.prototype, 'scrollTo');
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const waiting = () => aPaper().waiting().own().build();

async function openForm(missing: string[] = []) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: true, hr_staff_file_enabled: true });
  mockApi.answer('GET', PATH, myPapers([], missing));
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

test('a kind, a file and its last day are sent; the paper then waits in the list', async () => {
  await openForm();
  await fireEvent.press(screen.getByRole('radio', { name: RESIDENCE.name_ar }));
  expect(screen.getByRole('button', { name: M.send })).toBeDisabled();
  await press(M.sources.document);
  expect(await screen.findByText(M.picked.replace('{name}', 'scan.pdf'))).toBeTruthy();
  await pickDay('paper-until', '2030-05-20');
  mockApi.answer('GET', PATH, myPapers([waiting()]));
  await press(M.send);
  expect(await screen.findByText(M.sent)).toBeTruthy();
  expect(toTop).toHaveBeenCalledWith({ y: 0, animated: false });
  expect(await screen.findByText(t.hr.papers.states.waiting)).toBeTruthy();
  expect(mockApi.writes().map(({ path, body }) => [path, body])).toEqual([
    [`${PATH}/upload-url`, { mime: 'application/pdf', size: 7 }],
    [PATH, { kind_id: RESIDENCE.id, valid_until: '2030-05-20', path: 'staff/p.pdf' }],
  ]);
  expect(screen.queryByRole('button', { name: M.send })).toBeNull();
});

test('the pickers offer a picture or a PDF, and the camera gives its reason', async () => {
  await openForm();
  await press(M.sources.camera);
  expect(pick).toHaveBeenCalledWith('camera', {
    documents: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    camera: { rationale: M.cameraRationale, confirm: M.takePhoto },
  });
});

test('two taps before the picker opens are one: the phone refuses a second picker', async () => {
  await openForm();
  const button = screen.getByRole('button', { name: M.sources.document });
  await act(async () => {
    void fireEvent.press(button);
    void fireEvent.press(button);
  });
  expect(await screen.findByText(M.picked.replace('{name}', 'scan.pdf'))).toBeTruthy();
  expect(pick).toHaveBeenCalledTimes(1);
});

test('a missing paper opens the form with its kind chosen', async () => {
  await openForm([RESIDENCE.id]);
  await press(RESIDENCE.name_ar);
  expect(screen.getByRole('radio', { name: RESIDENCE.name_ar, checked: true })).toBeTruthy();
  expect(screen.getByRole('radio', { name: IDENTITY.name_ar, checked: false })).toBeTruthy();
});

test('a last day in the past cannot be picked', async () => {
  await openForm();
  await fireEvent.press(screen.getByTestId('paper-until'));
  const first = dayOf((await dialogProps()).minimumDate);
  expect(first).toBe(localDateIn(currentServerNow(), viewerTz()));
});

test('a last day picked by mistake is taken off again, and none is sent', async () => {
  await openForm();
  expect(screen.queryByRole('button', { name: M.noUntil })).toBeNull();
  await press(M.sources.document);
  await screen.findByText(M.picked.replace('{name}', 'scan.pdf'));
  await pickDay('paper-until', '2030-05-20');
  await press(M.noUntil);
  expect(screen.getByTestId('paper-until')).toHaveTextContent(t.lessonTimes.pickDate);
  expect(screen.queryByRole('button', { name: M.noUntil })).toBeNull();
  await press(M.send);
  await screen.findByText(M.sent);
  expect(mockApi.writes().at(-1)?.body).toEqual({ kind_id: IDENTITY.id, path: 'staff/p.pdf' });
});

test('the form can be left without sending; the button to open it is back', async () => {
  await openForm();
  await press(t.common.cancel);
  expect(screen.queryByRole('button', { name: M.send })).toBeNull();
  expect(screen.getByRole('button', { name: M.add })).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});
