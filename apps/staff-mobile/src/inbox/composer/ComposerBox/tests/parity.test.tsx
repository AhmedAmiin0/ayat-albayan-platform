import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { t } from '@ab/mobile-kit';
import { WA_TEXT_MAX } from '@ab/shared';
import { clearComposerDrafts } from '@/inbox/composer/draft-store';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { showComposer } from './composer-box.testing';

const mockApiSend = jest.fn();
const mockApi = mockCall();
const GATE = { open: true, reason: null, queued: 0 };
mockApi.onRead(byPath(jest.fn(async (path: string) => (path.includes('saved') ? [] : GATE))));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: {
    storage: { from: () => ({ uploadToSignedUrl: async () => ({ data: {}, error: null }) }) },
  },
}));
jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  getCameraPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

const c = t.inbox.composer;
const W = t.crm.inbox.composer;
const box = () => screen.getByLabelText(t.crm.inbox.composer.placeholder);
const tools = () => within(screen.getByTestId('composer-tools'));
const send = () => screen.getByRole('button', { name: c.send });

afterEach(() => clearComposerDrafts());
beforeEach(() => jest.clearAllMocks());

test('the text box is the @expo/ui field on its own row, the tools under it', async () => {
  await showComposer();
  expect(box()).toHaveProp('expoUi', true);
  expect(
    within(screen.getByTestId('composer-tools')).queryByLabelText(t.crm.inbox.composer.placeholder),
  ).toBeNull();
  const names = [W.emojiStickers, W.quickReplies, c.attach, c.camera];
  for (const name of names) expect(tools().getByRole('button', { name })).toBeTruthy();
  expect(tools().getByRole('button', { name: c.send })).toBeTruthy();
});

test('the emoji goes in at the caret the native field reports', async () => {
  await showComposer();
  await fireEvent.changeText(box(), 'السلام عليكم');
  await fireEvent(box(), 'selectionChange', { start: 6, end: 6 });
  await fireEvent.press(tools().getByRole('button', { name: W.emojiStickers }));
  const sheet = within(screen.getByTestId('emoji-sheet'));
  await fireEvent.press(sheet.getByRole('button', { name: '🌹' }));
  expect(box()).toHaveDisplayValue('السلام🌹 عليكم');
  await fireEvent.press(sheet.getByRole('button', { name: c.emojiDone }));
  expect(screen.queryByTestId('emoji-sheet')).toBeNull();
});

test('the camera button sends a photo taken now', async () => {
  mockApiSend
    .mockResolvedValueOnce({ bucket: 'wa-media', path: 'out/x.jpg', token: 't', signed_url: 'u' })
    .mockResolvedValueOnce({ id: 'p1' });
  const asset = {
    uri: 'file:///c.jpg',
    width: 1,
    height: 1,
    base64: 'aGk=',
    mimeType: 'image/jpeg',
  };
  jest
    .mocked(ImagePicker.launchCameraAsync)
    .mockResolvedValue({ canceled: false, assets: [asset] });
  await showComposer();
  await fireEvent.press(tools().getByRole('button', { name: c.camera }));
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledTimes(2));
  expect(mockApiSend.mock.calls[0]?.[2]).toMatchObject({ mime: 'image/jpeg' });
});

test('the paperclip keeps its sheet: gallery, camera, PDF, template, quick replies, emoji', async () => {
  await showComposer();
  await fireEvent.press(tools().getByRole('button', { name: c.attach }));
  const sheet = within(screen.getByTestId('attach-sheet'));
  for (const name of [c.gallery, c.camera, c.document, c.modeTemplate, c.emoji]) {
    expect(sheet.getByRole('button', { name })).toBeTruthy();
  }
});

test('the quick-replies button opens the saved replies', async () => {
  await showComposer();
  await fireEvent.press(tools().getByRole('button', { name: W.quickReplies }));
  expect(await screen.findByLabelText(t.savedReplies.search)).toBeTruthy();
});

test('a teacher gets emoji and the template icon only; «أرسل» waits for text', async () => {
  await showComposer({ kind: 'teacher', teacherId: 't1' });
  expect(tools().getByRole('button', { name: W.emoji })).toBeTruthy();
  expect(tools().getByRole('button', { name: c.sendTemplate })).toBeTruthy();
  for (const name of [c.attach, c.camera, W.quickReplies, c.voice.record]) {
    expect(screen.queryByRole('button', { name })).toBeNull();
  }
  expect(send().props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.changeText(box(), 'أحسنت');
  expect(send().props.accessibilityState).toMatchObject({ disabled: false });
});

const LINES = Array.from({ length: 200 }, (_, i) => `سطر ${i} `.padEnd(25, 'ب'));

test('5,000 characters on 200 lines stay whole in the box, and «أرسل» stays on', async () => {
  const long = LINES.join('\n');
  expect(long.length).toBeGreaterThanOrEqual(5000);
  await showComposer({ kind: 'teacher', teacherId: 't1' });
  await fireEvent.changeText(box(), long);
  expect(box()).toHaveDisplayValue(long);
  expect(box().props.maxLength).toBeUndefined();
  expect(screen.queryByText(c.tooLong)).toBeNull();
  expect(send().props.accessibilityState).toMatchObject({ disabled: false });
});

test('a long text within the limit is sent whole, lines and all', async () => {
  mockApiSend.mockReturnValue(new Promise(() => undefined));
  const text = LINES.join('\n').slice(0, WA_TEXT_MAX).trim();
  await showComposer();
  await fireEvent.changeText(box(), text);
  expect(screen.queryByText(c.tooLong)).toBeNull();
  await fireEvent.press(send());
  await waitFor(() => expect(mockApiSend).toHaveBeenCalled());
  expect(mockApiSend.mock.calls[0]?.[2]).toMatchObject({ text });
  expect(box()).toHaveDisplayValue('');
});

test('the full-screen editor is titled for the chat and keeps the text', async () => {
  await showComposer();
  await fireEvent.changeText(box(), 'سلام');
  await fireEvent.press(screen.getByRole('button', { name: t.crm.inbox.composer.expand }));
  const full = within(screen.getByTestId('full-editor'));
  expect(full.getByText(c.fullTitle.replace('{name}', 'هدى سالم'))).toBeTruthy();
  expect(full.getByLabelText(t.crm.inbox.composer.placeholder)).toHaveDisplayValue('سلام');
});
