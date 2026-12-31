import { setViewerPersonTz } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ApiError } from '../../../../lib/http/api';
import { t } from '../../../../lib/i18n/i18n';
import { CREDS, fakePlatform, LESSON, withInsets } from '../../../state/room-test-kit';
import { RoomScreen } from '../RoomScreen';

const MEETING = { kind: 'meeting', id: '0a5c2b1e-6c3e-4d61-9a43-1b2f9b8e7d11' } as const;
const R = t.meetings.internal.refusal;
const E = t.classroom.error;
type Target = (typeof MEETING | typeof LESSON) & { tz?: string };
const EARLY = { code: 'join_not_open_yet', opens_at: '2026-10-05T11:30:00.000Z' };

const refuse = async (target: Target, status: number, body: object) => {
  const fetchJoin = jest.fn(async () => CREDS).mockRejectedValueOnce(new ApiError(status, body));
  await render(
    withInsets(
      <RoomScreen
        platform={fakePlatform()}
        target={{ kind: target.kind, id: target.id }}
        tz={target.tz}
        onExit={jest.fn()}
        fetchJoin={fetchJoin}
      />,
    ),
  );
  await fireEvent.press(await screen.findByRole('button', { name: t.mobileRoom.preview.join }));
};

afterEach(() => setViewerPersonTz(null));

test('a meeting not open yet names when it opens, in the viewer’s zone', async () => {
  setViewerPersonTz('Asia/Riyadh');
  await refuse(MEETING, 403, EARLY);
  const [before = ''] = R.notOpenAt.split('{when}');
  const line = await screen.findByText(new RegExp(before));
  expect(line).toHaveTextContent(/14:30/);
  expect(screen.queryByText(E.join_not_open_yet)).toBeNull();
});

test.each([
  ['with no opens_at', 403, ['join_not_open_yet', R.notOpen]],
  ['closed', 410, ['join_closed', R.closed]],
  ['not allowed', 403, ['forbidden', R.forbidden]],
  ['ended, the shared line', 410, ['meeting_ended', E.meeting_ended]],
])('a meeting refused, %s', async (_case, status, [code, words = '']) => {
  await refuse(MEETING, status, { code });
  expect(await screen.findByText(words)).toBeTruthy();
});

test('a lesson keeps its own words', async () => {
  await refuse(LESSON, 403, EARLY);
  expect(await screen.findByText(E.join_not_open_yet)).toBeTruthy();
});

test('an app whose chat is on another clock names the same hour as its card', async () => {
  setViewerPersonTz('Asia/Riyadh');
  await refuse({ ...MEETING, tz: 'Asia/Tokyo' }, 403, EARLY);
  expect(await screen.findByText(/20:30/)).toBeTruthy();
});
