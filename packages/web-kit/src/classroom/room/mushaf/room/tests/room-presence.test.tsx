import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  memoryStorage,
  mushafFrom,
  mushafSent,
  openMushafRoom,
  TEACHER,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-room.fixture';
import { renderWithClient } from '@ab/web-kit/testing/query-render';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import { fakeClient, tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { fakeFiles, fakeFont } from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-pages.fixture';

const GUARDIAN = { identity: 'g-1', role: 'guardian' } as const;

describe('the room page: joins and reloads', () => {
  it('the teacher pushes the shared page to a guardian who joins', () => {
    const { client } = openMushafRoom({ role: 'teacher' });
    act(() => screen.getByTestId('mushaf-share').click());
    act(() => client.presence({ t: 'joined', who: GUARDIAN }));
    const toGuardian = mushafSent(client).filter((x) => x.to?.includes('g-1'));
    expect(toGuardian.map((x) => x.msg)).toEqual([
      expect.objectContaining({ t: 'sync', first: true, on: true, p: 1 }),
    ]);
  });

  it('a reloaded teacher comes back to its shared page and pushes it to the room', async () => {
    const storage = memoryStorage();
    const first = openMushafRoom({ role: 'teacher', mushaf: { storage } });
    act(() => screen.getByTestId('mushaf-share').click());
    first.view.unmount();
    const client = fakeClient({ tiles: [tile({ key: 'me-2', isLocal: true, role: 'teacher' })] });
    const join = { url: 'wss://lk.test', token: 'tok', room: 'lesson-L1' };
    const teacherJoin = { ...join, role: 'teacher' as const };
    const options = { enabled: true, files: fakeFiles(), font: fakeFont(), storage };
    renderWithClient(<ClassroomRoom join={teacherJoin} make={() => client} mushaf={options} />);
    expect(await screen.findByTestId('mushaf-stage')).toBeTruthy();
    const broadcast = mushafSent(client).filter((x) => x.msg?.t === 'sync' && !x.to);
    const pushed = broadcast.map((x) => x.msg);
    expect(pushed).toEqual([expect.objectContaining({ first: true, on: true })]);
  });

  it('a page pushed before this viewer is known in the room waits for its store', async () => {
    const client = fakeClient({ status: 'connecting', tiles: [] });
    const join = { url: 'wss://lk.test', token: 'tok', room: 'lesson-L1' };
    const storage = memoryStorage();
    const options = { enabled: true, files: fakeFiles(), font: fakeFont(), storage };
    renderWithClient(
      <ClassroomRoom join={{ ...join, role: 'guardian' }} make={() => client} mushaf={options} />,
    );
    act(() => mushafFrom(client, TEACHER)({ t: 'open', on: true, p: 4 }));
    act(() => client.push({ status: 'connected', tiles: [tile({ key: 'g-1', isLocal: true })] }));
    expect((await screen.findByTestId('mushaf-stage')).dataset.page).toBe('4');
  });

  it('forgets the saved page once the room is ended for everyone', () => {
    const storage = memoryStorage();
    const { client } = openMushafRoom({ role: 'teacher', mushaf: { storage } });
    act(() => screen.getByTestId('mushaf-share').click());
    expect(storage.items.size).toBe(1);
    act(() => client.push({ status: 'closed' }));
    expect(storage.items.size).toBe(0);
  });
});
