import { describe, expect, it } from 'vitest';
import { LESSON_ROOM } from '@/modules/teaching/classroom/agora/agora.fakes';
import { noticeOf } from '@/modules/teaching/classroom/agora/notices/agora-notice.schemas';
import { AT, posted, TS } from './agora-notices.fakes';

const said = { id: 'notice-1', room: LESSON_ROOM, at: AT };

describe('noticeOf', () => {
  it.each([103, 107])('%d is someone coming in', (event) => {
    const joined = { ...said, kind: 'joined', uid: 1001, seconds: 0, seq: 1 };
    expect(noticeOf(posted(event))).toEqual(joined);
  });

  it.each([104, 108])('%d is someone leaving, with the seconds Agora counted', (event) => {
    const left = { ...said, kind: 'left', uid: 1001, seconds: 610, seq: 1 };
    expect(noticeOf(posted(event, { reason: 1, duration: 610 }))).toEqual(left);
  });

  it('a leave without its seconds still says that the person left', () => {
    expect(noticeOf(posted(104))).toMatchObject({ kind: 'left', seconds: 0 });
  });

  it('102 is the end of the whole room', () => {
    const gone = posted(102, { uid: undefined, lastUid: 1001 });
    expect(noticeOf(gone)).toEqual({ ...said, kind: 'finished', uid: 0, seconds: 0, seq: 1 });
  });

  it.each([undefined, 'x', 2 ** 60])('without a usable order (%s) the time orders it', (seq) => {
    expect(noticeOf(posted(103, { clientSeq: seq }))).toMatchObject({ seq: TS * 1000 });
  });

  it.each([
    ['the room was made (101)', posted(101)],
    ['a listener of a live stream (105)', posted(105)],
    ['another Agora product', { ...posted(103), productId: 3 }],
    ['no room name', posted(103, { channelName: '' })],
    ['a number we never give', posted(103, { uid: 0 })],
    ['a time that is no number', posted(103, { ts: `${TS}` })],
    ['no payload', { noticeId: 'n', productId: 1, eventType: 103 }],
    ['text', 'hello'],
    ['nothing', undefined],
  ])('%s is null: acknowledged and left alone', (_what, body) => {
    expect(noticeOf(body)).toBeNull();
  });
});
