import { ROOM_CONTROL_TOPIC, type JoinRole, type MuteSource } from '@ab/schedule';
import type { IAgoraRTCClient } from 'agora-rtc-sdk-ng/esm';
import type { RoomSender } from '@ab/web-kit/classroom/room/components/room-types';
import { createControl, type Control } from '@ab/web-kit/classroom/room/agora/control';
import type { Directory } from '@ab/web-kit/classroom/room/agora/people';
import { sendStream } from '@ab/web-kit/classroom/room/agora/sdk';
import { createWire, type Wire, type WireLetter } from '@ab/web-kit/classroom/room/agora/wire';
import type { CallEvents } from './call.types';

interface LettersOptions {
  client: IAgoraRTCClient;
  me: { identity: string; role: JoinRole };
  directory: Directory;
  data: CallEvents['data'];
  mute: (source: MuteSource) => Promise<void>;
  /** The other people here. */
  others: () => readonly RoomSender[];
}

const mayWrite = ({ role }: RoomSender): boolean => role !== 'guardian';

/** What the people of the room write to each other, and the engine's own messages among it. */
export function openLetters(options: LettersOptions): { wire: Wire; control: Control } {
  const { client, me, directory, data, mute, others } = options;
  const deliver = async (uid: number, { topic, payload }: WireLetter): Promise<void> => {
    const from = await directory.known(uid);
    // A guardian only listens, on LiveKit too: what a changed page of theirs sends is dropped.
    if (!from || from.role === 'guardian') return;
    if (topic === ROOM_CONTROL_TOPIC) return control.hear(payload, from);
    data({ bytes: payload, topic, from: { identity: from.identity, role: from.role } });
  };
  const wire = createWire({
    identity: me.identity,
    send: (packet) => sendStream(client, packet),
    deliver,
    writers: () => 1 + others().filter(mayWrite).length,
  });
  const control = createControl({ me, directory, send: wire.send, mute });
  client.on('stream-message', (uid, packet) => void wire.receive(Number(uid), packet));
  client.on('user-left', ({ uid }) => wire.forget(Number(uid)));
  return { wire, control };
}
