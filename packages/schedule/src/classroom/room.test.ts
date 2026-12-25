import { describe, expect, it } from 'vitest';
import {
  CHAT_TOPIC,
  chatOpen,
  dropsChat,
  lessonOfRoom,
  lessonRoomName,
  looksLikeFamilyToken,
  meetingRoomName,
} from './room';

describe('looksLikeFamilyToken', () => {
  it('70 url-safe characters: a family join token', () => {
    expect(looksLikeFamilyToken('a'.repeat(48) + 'B-_'.repeat(7) + 'x')).toBe(true);
  });

  it('a random lesson link (32), a wrong length or a dotted token is not', () => {
    expect(looksLikeFamilyToken('a'.repeat(32))).toBe(false);
    expect(looksLikeFamilyToken('a'.repeat(69))).toBe(false);
    expect(looksLikeFamilyToken('a'.repeat(71))).toBe(false);
    expect(looksLikeFamilyToken(`.${'a'.repeat(70)}`)).toBe(false);
    expect(looksLikeFamilyToken(`${'a'.repeat(70)}.`)).toBe(false);
    expect(looksLikeFamilyToken(`${'a'.repeat(48)}.${'b'.repeat(21)}`)).toBe(false);
  });
});

describe('lessonRoomName', () => {
  it('is lesson-<id>', () => {
    expect(lessonRoomName('0b1c2d3e-0000-4000-8000-000000000001')).toBe(
      'lesson-0b1c2d3e-0000-4000-8000-000000000001',
    );
  });
});

describe('lessonOfRoom: the lesson a LiveKit room belongs to', () => {
  const lesson = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

  it('reads the lesson back from its own room name', () => {
    expect(lessonOfRoom(lessonRoomName(lesson))).toBe(lesson);
  });

  it('is null for a meeting room, a bare prefix or anything that is not a lesson id', () => {
    for (const room of [meetingRoomName(lesson), 'lesson-', 'lesson-42', lesson, '']) {
      expect(lessonOfRoom(room)).toBeNull();
    }
  });
});

describe('text chat in the room (none in a trial lesson)', () => {
  it('is open unless the join says chat: false', () => {
    expect(chatOpen({ chat: false })).toBe(false);
    expect(chatOpen({ chat: true })).toBe(true);
    expect(chatOpen({})).toBe(true);
  });

  it('drops only chat-topic data, and only while chat is off', () => {
    expect(dropsChat(false, CHAT_TOPIC)).toBe(true);
    expect(dropsChat(false, 'board')).toBe(false);
    expect(dropsChat(false, 'share-request')).toBe(false);
    expect(dropsChat(false, undefined)).toBe(false);
    expect(dropsChat(true, CHAT_TOPIC)).toBe(false);
  });
});
