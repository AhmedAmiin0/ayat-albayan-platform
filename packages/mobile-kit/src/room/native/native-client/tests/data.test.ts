import { createNativeClient } from '../native-client';
import { fakeLivekit, fakeParticipant } from '../../fake-livekit';
import type { LiveKitNative } from '../../livekit-native';

const META = (role: string) => JSON.stringify({ role });
const bytes = new Uint8Array([1, 2, 3]);

const setup = () => {
  const f = fakeLivekit();
  const client = createNativeClient({ lk: f.lk } as LiveKitNative);
  return { ...f, client };
};

test('publishes reliably on the topic, to some identities only when asked', () => {
  const { client, local } = setup();
  client.sendData(bytes, { topic: 'mushaf' });
  client.sendData(bytes, { topic: 'mushaf', to: ['guest-1'] });
  expect(local.publishData).toHaveBeenNthCalledWith(1, bytes, { reliable: true, topic: 'mushaf' });
  expect(local.publishData).toHaveBeenNthCalledWith(2, bytes, {
    reliable: true,
    topic: 'mushaf',
    destinationIdentities: ['guest-1'],
  });
});

test('a refused publish (a guardian token cannot send data) never throws', async () => {
  const { client, local } = setup();
  local.publishData.mockRejectedValueOnce(new Error('no permission'));
  local.publishData.mockImplementationOnce(() => {
    throw new Error('not connected');
  });
  expect(() => client.sendData(bytes, { topic: 'mushaf' })).not.toThrow();
  expect(() => client.sendData(bytes, { topic: 'mushaf' })).not.toThrow();
  await Promise.resolve();
});

test('a packet carries the sender identity and the role of its token, never of the payload', () => {
  const { client, emit } = setup();
  const heard = jest.fn();
  const off = client.onData(heard);
  const teacher = fakeParticipant('teacher-1', META('teacher'));
  emit('DataReceived', bytes, teacher, 0, 'mushaf');
  emit('DataReceived', bytes, undefined, 0, 'mushaf');
  emit('DataReceived', bytes, fakeParticipant('x-1', '{'), 0, 'mushaf');
  expect(heard.mock.calls).toEqual([
    [{ bytes, topic: 'mushaf', from: { identity: 'teacher-1', role: 'teacher' } }],
    [{ bytes, topic: 'mushaf', from: { identity: 'x-1', role: null } }],
  ]);
  off();
  emit('DataReceived', bytes, teacher, 0, 'mushaf');
  expect(heard).toHaveBeenCalledTimes(2);
});

test('lists the others in the room, then tells who connects and disconnects', () => {
  const { client, room, emit } = setup();
  room.remoteParticipants.set('g', fakeParticipant('guardian-1', META('guardian')));
  expect(client.participants()).toEqual([{ identity: 'guardian-1', role: 'guardian' }]);
  const seen = jest.fn();
  const off = client.onPeers(seen);
  const student = fakeParticipant('guest-2', META('guest'));
  emit('ParticipantConnected', student);
  emit('ParticipantDisconnected', student);
  off();
  emit('ParticipantConnected', student);
  expect(seen.mock.calls).toEqual([
    [{ t: 'joined', who: { identity: 'guest-2', role: 'guest' } }],
    [{ t: 'left', who: { identity: 'guest-2', role: 'guest' } }],
  ]);
});
