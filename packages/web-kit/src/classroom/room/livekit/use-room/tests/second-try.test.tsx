import type { RoomJoinResult } from '@ab/schedule';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { saveChoice } from '@ab/web-kit/classroom/entry/saved-choice';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import type { MediaChoice, RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import { loading, TOKEN, URL } from '@ab/web-kit/classroom/room/engine/tests/loading-room.fixture';

const JOIN: RoomJoinResult = { url: URL, token: TOKEN, room: 'lesson-1', role: 'teacher' };
const { micOn, micOff, camOn, camOff } = t.classroom;
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

type Opening = ReturnType<typeof loading>;

const lostDownload = (first: Opening) => first.fail(new TypeError('Failed to fetch'));
const failedJoin = (first: Opening) => {
  first.client.connect.mockRejectedValue(new Error('boom'));
  first.arrive();
};

/** Presses the buttons while the SDK of the first try is on its way, then lets that try fail. */
async function secondTry(presses: readonly string[], fails: (first: Opening) => void) {
  const first = loading();
  const second = loading();
  const make = vi.fn<() => RoomClient>();
  make.mockReturnValueOnce(first.room).mockReturnValueOnce(second.room);
  render(<ClassroomRoom join={JOIN} make={make} variant={variantOf()} />);
  presses.forEach(press);
  await act(async () => fails(first));
  await waitFor(() => expect(make).toHaveBeenCalledTimes(2));
  return second;
}

/** A saved choice belongs to the family's device check; without one the page is the staff's. */
const variantOf = () => (localStorage.length > 0 ? 'family' : 'staff');
const choiceOf = async ({ client, arrive }: Opening): Promise<MediaChoice | undefined> => {
  await act(async () => arrive());
  return client.connect.mock.calls[0]?.[2];
};

afterEach(() => localStorage.clear());

describe.each([
  ['a lost download', lostDownload],
  ['a failed join', failedJoin],
])('the second try after %s', (_name, fails) => {
  it.each([
    ['a microphone closed', [micOn, micOff], { mic: false, cam: true }],
    ['one opened and closed again', [micOn, micOff, micOn, micOff], { mic: false, cam: true }],
    ['a camera closed', [camOn, camOff], { mic: true, cam: false }],
    ['one opened and closed again', [camOn, camOff, camOn, camOff], { mic: true, cam: false }],
    ['both closed', [micOn, camOn, camOff, micOff], { mic: false, cam: false }],
    ['a microphone opened last', [micOn, micOff, micOn], { mic: true, cam: true }],
  ])('starts with %s: %j', async (_what, presses, media) => {
    expect(await choiceOf(await secondTry(presses, fails))).toMatchObject(media);
  });

  it('starts with the page’s own choice when nobody pressed', async () => {
    saveChoice({ mic: false, cam: true, camId: 'back' });
    const media = await choiceOf(await secondTry([], fails));
    expect(media).toEqual({ mic: false, cam: true, camId: 'back' });
  });

  it('opens one the device check left closed when it was pressed on', async () => {
    saveChoice({ mic: false, cam: false, micId: 'usb' });
    const media = await choiceOf(await secondTry([micOn], fails));
    expect(media).toMatchObject({ mic: true, cam: false, micId: 'usb' });
  });

  it('counts a press made during it over the earlier ones', async () => {
    const second = await secondTry([micOn, micOff], fails);
    press(micOn);
    expect(await choiceOf(second)).toMatchObject({ mic: true, cam: true });
  });
});
