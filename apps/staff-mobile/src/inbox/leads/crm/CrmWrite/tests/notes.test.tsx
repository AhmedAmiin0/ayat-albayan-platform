import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { ChatComposer, space, t, type ComposerTab } from '@ab/mobile-kit';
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
  lookedUp,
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

test('a chat with no conversation yet keeps today’s box', async () => {
  crmScope.getState().clear();
  const client = crmClient();
  await renderWithQuery(<CrmWrite thread={PHONE}>{reply}</CrmWrite>, client);
  await waitFor(() => expect(lookedUp(client, PHONE)).toBeTruthy());
  expect(screen.queryByRole('tab', { name: N.label })).toBeNull();
});

test('a chat opened from a search has the note tab too', async () => {
  crmScope.getState().clear();
  answerCrm(mockApi, { linked: CHAT_ID });
  await show();
  expect(await screen.findByRole('tab', { name: N.label })).toBeTruthy();
});

test('without inbox.notes: no «ملاحظة داخلية» tab', async () => {
  await show({ role: 'sales', keys: ['inbox.read', 'inbox.send'] });
  expect(screen.getByLabelText('reply-box')).toBeTruthy();
  expect(screen.queryByRole('tab', { name: N.label })).toBeNull();
});

test('«ملاحظة داخلية»: the warning is the field’s placeholder, not a line of its own', async () => {
  await show();
  await fireEvent.press(screen.getByRole('tab', { name: N.label }));
  expect(screen.getByLabelText(N.field)).toBeTruthy();
  expect(screen.queryByText(N.excluded)).toBeNull();
});

test('the @ sits beside «حفظ الملاحظة», in a row inset from the box that may shrink', async () => {
  await show();
  await fireEvent.press(screen.getByRole('tab', { name: N.label }));
  const row = screen.getByTestId('note-actions');
  expect(row).toHaveStyle({
    flexDirection: 'row',
    flexShrink: 1,
    paddingEnd: space[1],
    paddingVertical: space[1],
  });
  expect(within(row).getByRole('button', { name: t.crm.inbox.screen.mention })).toBeTruthy();
  expect(within(row).getByRole('button', { name: N.save })).toBeTruthy();
  expect(screen.getByTestId('note-save')).toHaveStyle({ flexShrink: 1 });
});

test('«حفظ الملاحظة» saves the note with its @ mention', async () => {
  await show();
  await fireEvent.press(screen.getByRole('tab', { name: N.label }));
  await fireEvent.changeText(screen.getByLabelText(N.field), 'اتصلي بها مساءً');
  await fireEvent.press(screen.getByRole('button', { name: t.crm.inbox.screen.mention }));
  await fireEvent.press(await screen.findByRole('button', { name: 'هند' }));
  expect(screen.getByLabelText(N.field)).toHaveDisplayValue('اتصلي بها مساءً @هند ');
  await fireEvent.press(screen.getByRole('button', { name: N.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        path: `/crm/inbox/conversations/${CHAT_ID}/notes`,
        body: { body: 'اتصلي بها مساءً @هند', mentions: [HIND.build().id] },
      }),
    ),
  );
  await waitFor(() => expect(screen.getByLabelText(N.field)).toHaveDisplayValue(''));
  await fireEvent.press(screen.getByRole('tab', { name: t.inbox.reply.action }));
  expect(screen.getByLabelText('reply-box')).toBeTruthy();
});

test('a half-written note and its mention survive a look at the reply tab', async () => {
  await show();
  await fireEvent.press(screen.getByRole('tab', { name: N.label }));
  await fireEvent.changeText(screen.getByLabelText(N.field), 'اتصلي بها');
  await fireEvent.press(screen.getByRole('button', { name: t.crm.inbox.screen.mention }));
  await fireEvent.press(await screen.findByRole('button', { name: 'هند' }));
  await fireEvent.press(screen.getByRole('tab', { name: t.inbox.reply.action }));
  expect(screen.getByLabelText('reply-box')).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: N.label }));
  expect(screen.getByLabelText(N.field)).toHaveDisplayValue('اتصلي بها @هند ');
  await fireEvent.press(screen.getByRole('button', { name: N.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ body: { body: 'اتصلي بها @هند', mentions: [HIND.build().id] } }),
    ),
  );
});

test('preview: no box at all (nothing is sent or saved)', async () => {
  crmScope.getState().setPreview('teacher');
  await show();
  expect(screen.queryByLabelText('reply-box')).toBeNull();
  expect(screen.queryByTestId('note-composer')).toBeNull();
});
