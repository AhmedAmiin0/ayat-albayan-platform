// Test data only: the room screen joined and live, with the shared page's fake files and font.
import type { JoinRole, RoomTarget } from '@ab/schedule';
import { MUSHAF_TOPIC, type MushafMessage } from '@ab/shared/mushaf';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { freshQueryClient, renderWithQuery } from '../../../testing';
import type { BookRoomOptions } from '../../books';
import { RoomScreen } from '../../screen/RoomScreen';
import {
  CREDS,
  fakePlatform,
  LESSON,
  tile,
  withInsets,
  type FakePlatform,
} from '../../state/room-test-kit';
import { fakeFiles, fakeFont } from './mushaf-pages.fixture';

const TEACHER = { identity: 'teacher-9', role: 'teacher' as const };

interface LiveInput {
  role: JoinRole;
  enabled?: boolean;
  meet?: boolean;
  /** The lesson's books (off unless given). */
  books?: BookRoomOptions;
  /** The room it is in: a lesson by default. */
  target?: RoomTarget;
}

export async function liveRoom(input: LiveInput): Promise<FakePlatform> {
  const p = fakePlatform();
  const fetchJoin = jest.fn(async () => ({ ...CREDS, role: input.role, meet: input.meet }));
  const mushaf = { enabled: input.enabled ?? true, files: fakeFiles(), font: fakeFont() };
  const room = (
    <RoomScreen
      platform={p}
      target={input.target ?? LESSON}
      onExit={jest.fn()}
      fetchJoin={fetchJoin}
      chat={{ unread: 0, open: jest.fn(), whenLocked: 'hide' }}
      mushaf={mushaf}
      books={input.books}
    />
  );
  const client = freshQueryClient();
  await renderWithQuery(withInsets(room), client);
  await fireEvent.press(await screen.findByRole('button', { name: t.mobileRoom.preview.join }));
  const me = tile({ key: 'me:camera', identity: `${input.role}-1`, role: input.role, local: true });
  await act(async () => p.client.push({ status: 'connected', tiles: [me] }));
  return p;
}

const decoder = new TextDecoder();
const decode: (text: string) => unknown = JSON.parse;

/** What this viewer sent on the mushaf topic, decoded. */
export const mushafSent = (p: FakePlatform): unknown[] =>
  p.client.sendData.mock.calls
    .filter(([, options]: [Uint8Array, { topic: string }]) => options.topic === MUSHAF_TOPIC)
    .map(([bytes]: [Uint8Array]) => decode(decoder.decode(bytes)));

/** A message arrives from the teacher over the data channel. */
export async function fromTeacher(p: FakePlatform, msg: MushafMessage): Promise<void> {
  const bytes = new TextEncoder().encode(JSON.stringify(msg));
  await act(async () => p.client.deliver({ bytes, topic: MUSHAF_TOPIC, from: TEACHER }));
}
