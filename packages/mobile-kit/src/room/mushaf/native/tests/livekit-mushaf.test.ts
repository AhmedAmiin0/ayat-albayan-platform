import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import { nativeMushafPort } from '../livekit-mushaf.native.adapter';
import { fakePlatform } from '../../../state/room-test-kit';

const TEACHER = { identity: 'teacher-1', role: 'teacher' as const };
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

const setup = () => {
  const { client } = fakePlatform();
  return { client, port: nativeMushafPort(client) };
};

test('sends on the mushaf topic, to one late joiner when asked', () => {
  const { client, port } = setup();
  port.send({ t: 'goto', p: 2 });
  port.send({ t: 'sync-request' }, ['guest-1']);
  expect(client.sendData.mock.calls).toEqual([
    [bytes({ t: 'goto', p: 2 }), { topic: MUSHAF_TOPIC }],
    [bytes({ t: 'sync-request' }), { topic: MUSHAF_TOPIC, to: ['guest-1'] }],
  ]);
});

test('hands on only valid packets of its topic, with the sender from the transport', () => {
  const { client, port } = setup();
  const heard = jest.fn();
  const off = port.subscribe(heard);
  client.deliver({ bytes: bytes({ t: 'goto', p: 3 }), topic: 'chat', from: TEACHER });
  client.deliver({
    bytes: bytes({ t: 'goto', p: 3, by: 'x' }),
    topic: MUSHAF_TOPIC,
    from: TEACHER,
  });
  client.deliver({ bytes: new TextEncoder().encode('{'), topic: MUSHAF_TOPIC, from: TEACHER });
  expect(heard).not.toHaveBeenCalled();
  client.deliver({ bytes: bytes({ t: 'goto', p: 3 }), topic: MUSHAF_TOPIC, from: TEACHER });
  expect(heard).toHaveBeenCalledWith({ t: 'goto', p: 3 }, TEACHER);
  off();
  client.deliver({ bytes: bytes({ t: 'goto', p: 4 }), topic: MUSHAF_TOPIC, from: TEACHER });
  expect(heard).toHaveBeenCalledTimes(1);
});

test('a page pushed before anyone subscribes waits for the page store', () => {
  const { client, port } = setup();
  client.deliver({
    bytes: bytes({ t: 'open', on: true, p: 5 }),
    topic: MUSHAF_TOPIC,
    from: TEACHER,
  });
  const heard = jest.fn();
  port.subscribe(heard);
  expect(heard).toHaveBeenCalledWith({ t: 'open', on: true, p: 5 }, TEACHER);
});

test('tells who is here, then who connects and disconnects', () => {
  const { client, port } = setup();
  client.here([TEACHER]);
  const seen = jest.fn();
  const off = port.presence(seen);
  client.peer({ t: 'joined', who: { identity: 'guardian-1', role: 'guardian' } });
  off();
  client.peer({ t: 'left', who: { identity: 'guardian-1', role: 'guardian' } });
  expect(seen.mock.calls.map(([e]) => [e.t, e.who.identity])).toEqual([
    ['here', 'teacher-1'],
    ['joined', 'guardian-1'],
  ]);
});
