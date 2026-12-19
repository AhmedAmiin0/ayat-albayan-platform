import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ChatComposer, t, type ComposerTab } from '@ab/mobile-kit';
import { aTeamPerson } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmWrite } from '@/inbox/leads/crm/CrmWrite';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import {
  answerCrm,
  CHAT_ID,
  crmClient,
  crmRequests,
  openFromList,
  teamOf,
} from '@/inbox/leads/crm/testing/crm-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const PHONE = '+966598917071';
const N = t.crm.inbox.notes;
const HIND = aTeamPerson().as({ id: 'b1000000-0000-4000-8000-0000000000b1', name: 'هند' });

/** Today's reply box stand-in: the kit composer with whatever tabs it is given. */
const reply = (tabs: readonly ComposerTab[] | undefined) => (
  <ChatComposer
    text={{ value: '', onChangeText: jest.fn(), label: 'reply-box' }}
    tools={null}
    action={null}
    send={{ onSend: jest.fn(), disabled: true }}
    fullTitle="reply"
    tabs={tabs}
  />
);

const show = (options: Parameters<typeof crmClient>[0] = {}) =>
  renderWithQuery(<CrmWrite thread={PHONE}>{reply}</CrmWrite>, crmClient(options));

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
  openFromList(PHONE);
  answerCrm(mockApi, { team: teamOf({ people: [HIND.build()] }) });
});

test('switch off: today’s box with no tabs, and no crm request', async () => {
  await show({ on: false });
  expect(screen.getByLabelText('reply-box')).toBeTruthy();
  expect(screen.queryByRole('tab')).toBeNull();
  expect(crmRequests(mockApi)).toEqual([]);
});

test('a chat not opened from the gated list keeps today’s box', async () => {
  crmScope.getState().clear();
  await show();
  expect(screen.queryByRole('tab', { name: N.label })).toBeNull();
});

test('without inbox.notes: no «ملاحظة داخلية» tab', async () => {
  await show({ role: 'sales', keys: ['inbox.read', 'inbox.send'] });
  expect(screen.getByLabelText('reply-box')).toBeTruthy();
  expect(screen.queryByRole('tab', { name: N.label })).toBeNull();
});

test('«ملاحظة داخلية»: the note box, its warning, and «حفظ الملاحظة» with its @ mention', async () => {
  await show();
  await fireEvent.press(screen.getByRole('tab', { name: N.label }));
  expect(screen.getByText(N.excluded)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(N.placeholder), 'اتصلي بها مساءً');
  await fireEvent.press(screen.getByRole('button', { name: t.crm.inbox.screen.mention }));
  await fireEvent.press(await screen.findByRole('button', { name: 'هند' }));
  expect(screen.getByLabelText(N.placeholder)).toHaveDisplayValue('اتصلي بها مساءً @هند ');
  await fireEvent.press(screen.getByRole('button', { name: N.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        path: `/crm/inbox/conversations/${CHAT_ID}/notes`,
        body: { body: 'اتصلي بها مساءً @هند', mentions: [HIND.build().id] },
      }),
    ),
  );
  await waitFor(() => expect(screen.getByLabelText(N.placeholder)).toHaveDisplayValue(''));
  await fireEvent.press(screen.getByRole('tab', { name: t.inbox.reply.action }));
  expect(screen.getByLabelText('reply-box')).toBeTruthy();
});

test('preview: no box at all (nothing is sent or saved)', async () => {
  crmScope.getState().setPreview('teacher');
  await show();
  expect(screen.queryByLabelText('reply-box')).toBeNull();
  expect(screen.queryByTestId('note-composer')).toBeNull();
});
