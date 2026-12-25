import type { RoomJoinResult } from '@ab/schedule';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';

const sdk = vi.hoisted(() => ({
  connect: vi.fn(() => Promise.resolve()),
  rooms: () => [] as { localParticipant: Tracks }[],
}));
interface Tracks {
  isMicrophoneEnabled: boolean;
  isCameraEnabled: boolean;
}

vi.mock('livekit-client', async () => {
  const { livekitClient } =
    await import('@ab/web-kit/classroom/room/engine/tests/livekit-client.fixture');
  const { rooms, ...client } = livekitClient(sdk.connect);
  sdk.rooms = () => rooms;
  return client;
});

const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};
const { micOn, micOff, camOn, camOff } = t.classroom;
const button = (name: string) => screen.getByRole('button', { name });

describe('the buttons and the real tracks once the second try is in', () => {
  it.each([
    {
      what: 'a microphone',
      presses: [micOn, micOff],
      shown: [micOn, camOff],
      mic: false,
      cam: true,
    },
    { what: 'a camera', presses: [camOn, camOff], shown: [micOff, camOn], mic: true, cam: false },
  ])('say the same of $what closed before it', async ({ presses, shown, mic, cam }) => {
    const before = sdk.rooms().length;
    sdk.connect.mockRejectedValueOnce(new Error('boom'));
    render(<ClassroomRoom join={JOIN} />);
    presses.forEach((name) => fireEvent.click(button(name)));
    await waitFor(() => expect(sdk.rooms()).toHaveLength(before + 2));
    await waitFor(() => shown.forEach((name) => expect(button(name)).toBeTruthy()));
    const me = sdk.rooms().at(-1)?.localParticipant;
    expect({ mic: me?.isMicrophoneEnabled, cam: me?.isCameraEnabled }).toEqual({ mic, cam });
  });
});
