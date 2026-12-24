import { screen, within } from '@testing-library/react-native';
import type { CrmInboxRow } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { aConversationRow } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmInboxList } from '@/inbox/leads/crm/CrmInboxList';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import { inboxDensity } from '@/inbox/threads-list/density';
import { answerCrm, crmClient, pageOf } from '@/inbox/leads/crm/testing/crm-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const M = t.inbox.media;
const NONE = { last_preview: null, last_media_mime: null, last_template_key: null };
const YOU = t.inbox.you;
const TEMPLATE = t.inbox.templateLine.replace('{name}', t.templates.names.booking_confirmation);

async function previewOf(last: Partial<CrmInboxRow>, role: 'admin' | 'teacher' = 'admin') {
  const chat = aConversationRow()
    .lastMessage({ ...NONE, ...last })
    .build();
  answerCrm(mockApi, { page: pageOf([chat]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role }));
  await screen.findByTestId('chat-row');
  return within(screen.getByTestId('chat-row')).getByTestId('crm-row-preview');
}

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
  inboxDensity.getState().setCompact(false);
});

test.each([
  [
    'a photo with its caption',
    { last_media_mime: 'image/jpeg', last_preview: 'الواجب' },
    `${M.image}: الواجب`,
  ],
  ['a voice note', { last_media_mime: 'audio/ogg' }, M.audio],
  ['a sticker', { last_media_mime: 'image/webp' }, M.sticker],
  ['a file', { last_media_mime: 'application/pdf' }, M.document],
  ['a video', { last_media_mime: 'video/mp4' }, M.video],
  [
    'a template we sent',
    { last_direction: 'outbound', last_template_key: 'booking_confirmation' },
    `${YOU} ${TEMPLATE}`,
  ],
  ['our own text', { last_direction: 'outbound', last_preview: 'أهلًا' }, `${YOU} أهلًا`],
  ['a deleted message', { last_note: 'deleted' }, t.inbox.deletedMessage],
  ['the ad’s welcome, its own text', { last_note: 'ad_welcome', last_preview: 'مرحبًا' }, 'مرحبًا'],
  ['the ad’s welcome with no text', { last_note: 'ad_welcome' }, t.inbox.adWelcome],
  [
    'our unsupported message',
    { last_note: 'unsupported', last_direction: 'outbound' },
    `${YOU} ${t.inbox.unsupportedEcho}`,
  ],
  ['Meta’s unsupported', { last_unsupported: true }, t.inbox.previewUnsupported],
  ['nothing known', {}, M.other],
] as const)('%s', async (_kind, last, words) => {
  expect(await previewOf(last)).toHaveTextContent(words);
});

test('an older server sends only the text: a caption-less file still has a line', async () => {
  const chat = aConversationRow().previewing(null).build();
  answerCrm(mockApi, { page: pageOf([chat]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await screen.findByTestId('chat-row');
  expect(screen.getByTestId('crm-row-preview')).toHaveTextContent(M.other);
});

test('a teacher’s row words the last message the same way', async () => {
  expect(await previewOf({ last_media_mime: 'audio/ogg' }, 'teacher')).toHaveTextContent(M.audio);
});

test('the compact list still hides the preview', async () => {
  inboxDensity.getState().setCompact(true);
  const chat = aConversationRow().lastMessage({ last_media_mime: 'image/jpeg' }).build();
  answerCrm(mockApi, { page: pageOf([chat]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await screen.findByTestId('chat-row');
  expect(screen.queryByTestId('crm-row-preview')).toBeNull();
});
