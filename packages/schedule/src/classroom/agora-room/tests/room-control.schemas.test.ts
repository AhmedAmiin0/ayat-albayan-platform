import { describe, expect, it } from 'vitest';
import { CHAT_TOPIC } from '../../room';
import { ROOM_CONTROL_TOPIC, roomControlSchema } from '..';

const TO = 'guest-0123456789ab';

describe('roomControlSchema (docs/82 §4, topic ab-room)', () => {
  it('has a topic of its own, never the chat’s', () => {
    expect(ROOM_CONTROL_TOPIC).toBe('ab-room');
    expect(ROOM_CONTROL_TOPIC).not.toBe(CHAT_TOPIC);
  });

  it.each([
    { t: 'mute', to: TO, source: 'microphone' },
    { t: 'mute', to: TO, source: 'camera' },
    { t: 'share', to: TO, allow: true },
    { t: 'share', to: TO, allow: false },
  ])('reads %j', (message) => expect(roomControlSchema.parse(message)).toEqual(message));

  it.each([
    { t: 'remove', to: TO },
    { t: 'mute', to: TO },
    { t: 'mute', to: TO, source: 'screen' },
    { t: 'mute', source: 'microphone' },
    { t: 'share', to: TO, allow: 'yes' },
    null,
  ])('refuses %j', (message) => expect(roomControlSchema.safeParse(message).success).toBe(false));
});
