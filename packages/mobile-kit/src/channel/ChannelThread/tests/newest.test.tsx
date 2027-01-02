import { channelKey, showNewest } from '@ab/client-core';
import type { ChannelMessageView } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { FlatList } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { freshQueryClient, renderWithQuery } from '../../../testing/query';
import { channelMessage, channelPage } from '../../testing/channel-fixtures';
import { ChannelThread } from '../ChannelThread';

// docs/31 §2 item 6: what a reader scrolled up into older messages sees of a new one.

const mockApi = mockCall();
jest.mock('../../../lib/http/api', () => ({
  ...jest.requireActual('../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const scrollTo = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(jest.fn());

const REFS = { audience: 'teacher', studentId: 's1' } as const;
const at = (minute: number) => `2026-10-27T10:0${minute}:00.000Z`;
const said = (minute: number, over: Partial<ChannelMessageView> = {}) =>
  channelMessage({ id: `m${minute}`, body: `رسالة ${minute}`, created_at: at(minute), ...over });
const serve = (...messages: ChannelMessageView[]) =>
  mockApi.onRead(() => channelPage({ messages }));
const marks = () => mockApi.writes().map((w) => w.body);
const button = () => screen.queryByRole('button', { name: t.studentChannel.newMessages });

async function open() {
  const client = freshQueryClient();
  await renderWithQuery(<ChannelThread refs={REFS} />, client);
  await screen.findByText('رسالة 1');
  const arrive = async (...messages: ChannelMessageView[]) => {
    serve(...messages);
    await act(() => client.invalidateQueries({ queryKey: channelKey('teacher', 's1') }));
    await screen.findByText(messages.at(-1)?.body ?? '');
  };
  return { arrive };
}

/** How far from the newest message the list now stands. */
const scrolled = (y: number) =>
  fireEvent.scroll(screen.getByTestId('channel-list'), {
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 400, height: 4000 },
      layoutMeasurement: { width: 400, height: 600 },
    },
  });

beforeEach(() => {
  scrollTo.mockClear();
  mockApi.reset('read');
  mockApi.reset('write');
  mockApi.onWrite(() => ({}));
  serve(said(1));
});

test('scrolled up, a new message shows the button and is not marked read until it is seen', async () => {
  const { arrive } = await open();
  await waitFor(() => expect(marks()).toEqual([{ at: at(1) }]));
  await scrolled(25);
  expect(button()).toBeNull();
  await arrive(said(1), said(2));
  expect(button()).toBeTruthy();
  expect(marks()).toEqual([{ at: at(1) }]);
  await fireEvent.press(screen.getByText(t.studentChannel.newMessages));
  expect(scrollTo).toHaveBeenCalledWith({ offset: 0, animated: true });
  await scrolled(0);
  await waitFor(() => expect(marks()).toEqual([{ at: at(1) }, { at: at(2) }]));
  expect(button()).toBeNull();
});

test('at the newest message the next one is read at once, with no button', async () => {
  const { arrive } = await open();
  await scrolled(24);
  await arrive(said(1), said(2));
  await waitFor(() => expect(marks()).toContainEqual({ at: at(2) }));
  expect(button()).toBeNull();
});

test('scrolled up, the reader’s own message from elsewhere shows no button', async () => {
  const { arrive } = await open();
  await scrolled(300);
  await arrive(said(1), said(2, { mine: true }));
  expect(button()).toBeNull();
});

test('scrolling away and back marks nothing read twice', async () => {
  await open();
  await waitFor(() => expect(marks()).toHaveLength(1));
  await scrolled(300);
  await scrolled(0);
  expect(marks()).toHaveLength(1);
});

test('a tapped notice brings the open chat to its newest message, another chat’s does not', async () => {
  await open();
  await scrolled(300);
  await act(async () => showNewest({ ...REFS, studentId: 's2' }));
  expect(scrollTo).not.toHaveBeenCalled();
  await act(async () => showNewest(REFS));
  expect(scrollTo).toHaveBeenCalledWith({ offset: 0, animated: true });
});
