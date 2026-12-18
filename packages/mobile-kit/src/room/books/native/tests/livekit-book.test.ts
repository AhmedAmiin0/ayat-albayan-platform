import { BOOK_TOPIC } from '@ab/shared';
import { nativeBookPort } from '../livekit-book.native.adapter';
import { fakePlatform } from '../../../state/room-test-kit';

const TEACHER = { identity: 'teacher-1', role: 'teacher' as const };
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));
const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const band = { t: 'hl', id: ID, p: 2, x: 0.1, y: 0.2, w: 0.5, h: 0.04, c: 'pink' } as const;

test('sends a band on the book topic', () => {
  const { client } = fakePlatform();
  nativeBookPort(client).send(band);
  expect(client.sendData.mock.calls).toEqual([[bytes(band), { topic: BOOK_TOPIC }]]);
});

test('hands on only valid packets of the book topic, with the sender from the transport', () => {
  const { client } = fakePlatform();
  const heard = jest.fn();
  nativeBookPort(client).subscribe(heard);
  client.deliver({ bytes: bytes(band), topic: 'mushaf', from: TEACHER });
  client.deliver({ bytes: bytes({ ...band, w: 0 }), topic: BOOK_TOPIC, from: TEACHER });
  expect(heard).not.toHaveBeenCalled();
  client.deliver({ bytes: bytes(band), topic: BOOK_TOPIC, from: TEACHER });
  expect(heard).toHaveBeenCalledWith(band, TEACHER);
});
