import { decodeMushaf, encodeMushaf, type MushafStorage } from '@ab/client-core/mushaf';
import type { JoinRole } from '@ab/schedule';
import { MUSHAF_TOPIC, type MushafMessage } from '@ab/shared/mushaf';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import { fakeClient, tile, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import type { MushafRoomOptions } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';
import { renderWithClient } from '@ab/web-kit/testing/query-render';
import { fakeFiles, fakeFont } from './mushaf-pages.fixture';

// Test data only: a room whose shared page is driven through the fake client's data channel.

export const TEACHER = { identity: 'teacher-1', role: 'teacher' } as const;
export const STUDENT = { identity: 'student-1', role: 'guest' } as const;

export interface MushafRoomInput {
  role: JoinRole;
  mushaf?: Partial<MushafRoomOptions>;
  meet?: boolean;
}

/** A storage in memory, so no test reads a page another test saved. */
export function memoryStorage(): MushafStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

/** The viewer in a connected room, its LiveKit identity `me-1`. */
export function openMushafRoom({ role, mushaf, meet }: MushafRoomInput) {
  const client = fakeClient({ tiles: [tile({ key: 'me-1', isLocal: true, role })] });
  const storage = memoryStorage();
  const options = { enabled: true, files: fakeFiles(), font: fakeFont(), storage, ...mushaf };
  const join = { url: 'wss://lk.test', token: 'tok', room: 'lesson-L1', role, meet };
  const view = renderWithClient(
    <ClassroomRoom join={join} make={() => client} mushaf={options} />,
  );
  return { client, view, options };
}

/** What this viewer sent on the mushaf topic, decoded, with the recipients. */
export function mushafSent(c: FakeClient): { msg: MushafMessage | null; to?: string[] }[] {
  return c.sendData.mock.calls
    .filter(([, o]) => o.topic === MUSHAF_TOPIC)
    .map(([bytes, o]) => ({ msg: decodeMushaf(bytes), ...(o.to && { to: o.to }) }));
}

/** A mushaf message from another participant. */
export function mushafFrom(c: FakeClient, who: { identity: string; role: JoinRole | null }) {
  return (msg: MushafMessage) =>
    c.receive({ bytes: encodeMushaf(msg) ?? new Uint8Array(), topic: MUSHAF_TOPIC, from: who });
}
