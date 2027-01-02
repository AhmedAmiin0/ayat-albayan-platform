import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import { useKeptPresses } from '@ab/web-kit/classroom/room/livekit/use-room';
import { fakeClient, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import {
  FAMILY_JOIN,
  fakeMedia,
  liveStream,
  refused,
  saveEarlierChoice,
} from './family-room.testing';

const press = (name: string) => act(async () => void fireEvent.click(button(name)));
const button = (name: string) => screen.getByRole('button', { name });
const startedWith = (client: FakeClient) => client.connect.mock.calls[0]?.[2];

interface PageProps {
  opening: number;
  clients: FakeClient[];
  room?: string;
}

/** The family's page: it opens its room again with a new token and remembers the presses. */
function Page({ opening, clients, room = FAMILY_JOIN.room }: PageProps) {
  const presses = useKeptPresses();
  const token = `tok-${opening}`;
  const make = () => clients[opening] ?? fakeClient();
  return (
    <ClassroomRoom
      key={token}
      join={{ ...FAMILY_JOIN, token, room }}
      make={make}
      variant="family"
      presses={presses}
    />
  );
}

function openPage() {
  const clients = [fakeClient(), fakeClient()] as const;
  const page = (opening: number, room?: string) => (
    <Page opening={opening} clients={[...clients]} {...(room && { room })} />
  );
  const { rerender } = render(page(0));
  return { clients, again: (room?: string) => rerender(page(1, room)) };
}

afterEach(() => localStorage.clear());

describe('the family joins again', () => {
  it('starts with the last press over the saved choice', async () => {
    saveEarlierChoice();
    const { clients, again } = openPage();
    await press(t.classroom.camOn);
    again();
    expect(startedWith(clients[0])).toMatchObject({ mic: true, cam: false });
    expect(startedWith(clients[1])).toMatchObject({ mic: true, cam: true });
  });

  it('another lesson opened from the same page starts with the saved choice, not the press', async () => {
    saveEarlierChoice();
    const { clients, again } = openPage();
    act(() => clients[0].push({ micOn: true }));
    await press(t.classroom.micOff);
    again('lesson-2');
    expect(startedWith(clients[1])).toMatchObject({ mic: true, cam: false });
  });

  it('what is picked in the device check counts over an earlier press', async () => {
    fakeMedia((c) => (c.audio ? refused() : Promise.resolve(liveStream())));
    const { clients, again } = openPage();
    await screen.findByText(t.classroom.error.mic_denied);
    await press(t.mobileRoom.preview.join);
    act(() => clients[0].push({ camOn: true }));
    await press(t.classroom.camOff);
    again();
    await screen.findByText(t.classroom.error.mic_denied);
    await press(t.mobileRoom.preview.join);
    expect(startedWith(clients[1])).toMatchObject({ mic: false, cam: true });
  });
});
