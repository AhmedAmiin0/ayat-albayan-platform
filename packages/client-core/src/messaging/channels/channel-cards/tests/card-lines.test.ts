import type { ChannelCard } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { cardLines } from '../card-lines';
import type { ChannelCardWords } from '../card-lines.types';

const words: ChannelCardWords = {
  ...{ rescheduleRequest: 'طلب', proposed: 'مقترح {time}', rescheduleAccepted: 'قبل' },
  ...{ rescheduleDeclined: 'رفض', newTime: 'جديد {time}', keptTime: 'كما هو {time}' },
  ...{ lessonStarted: 'بدأت', endsAt: 'تنتهي {time}' },
  lessonEnded: { one: 'دقيقة واحدة', two: 'دقيقتان', few: '{n} دقائق', other: '{n} دقيقة' },
  lessonReopened: 'أُعيد فتحها',
  ...{ lessonResource: 'مادة', meetingInvite: 'دعوة', meetingAt: 'الموعد {time}', now: 'الآن' },
  resourceKinds: { file: 'ملف', link: 'رابط', voice: 'صوت' },
};
const ID = 'b1000000-0000-4000-8000-000000000001';
const AT = '2026-12-16T18:00:00.000Z';
const ctx = { words, timeText: (iso: string) => `[${iso.slice(11, 16)}]` };
const lines = (card: ChannelCard) => cardLines(card, ctx);

describe('a chat card in the viewer words and zone', () => {
  it('a reschedule request: the proposed time, and the teacher decides', () => {
    const card = { type: 'reschedule_request', request_id: ID, lesson_id: ID } as const;
    expect(lines({ ...card, proposed_starts_at: AT })).toEqual({
      ...{ title: 'طلب', detail: 'مقترح [18:00]', icon: 'calendar', tone: 'brand' },
      ...{ decides: true, opens: false },
    });
  });

  it('an answer: accepted with the new time, declined with the time kept', () => {
    const answer = { type: 'reschedule_answer', request_id: ID, lesson_id: ID, starts_at: AT };
    const yes = lines({ ...answer, type: 'reschedule_answer', accepted: true });
    const no = lines({ ...answer, type: 'reschedule_answer', accepted: false });
    expect([yes.title, yes.detail, yes.icon, yes.tone]).toEqual([
      'قبل',
      'جديد [18:00]',
      'check',
      'success',
    ]);
    expect([no.title, no.detail, no.icon, no.tone]).toEqual([
      'رفض',
      'كما هو [18:00]',
      'cross',
      'danger',
    ]);
    expect([yes.decides, no.decides]).toEqual([false, false]);
  });

  it('a lesson start shows its end; an end shows its minutes', () => {
    const started = lines({ type: 'lesson_started', lesson_id: ID, ends_at: AT });
    const ended = lines({ type: 'lesson_ended', lesson_id: ID, minutes: 45 });
    expect([started.title, started.detail]).toEqual(['بدأت', 'تنتهي [18:00]']);
    expect([ended.title, ended.detail, ended.icon]).toEqual(['45 دقيقة', null, 'stop']);
  });

  it('an end counts its minutes with the Arabic count forms (3–10 take the few form)', () => {
    const of = (minutes: number) => lines({ type: 'lesson_ended', lesson_id: ID, minutes }).title;
    expect([of(1), of(2), of(3), of(10), of(11)]).toEqual([
      'دقيقة واحدة',
      'دقيقتان',
      '3 دقائق',
      '10 دقائق',
      '11 دقيقة',
    ]);
  });

  it('a resource opens (its file or link)', () => {
    const card = { type: 'lesson_resource', resource_id: ID, lesson_id: ID, kind: 'link' } as const;
    expect([lines(card).opens, lines(card).decides]).toEqual([true, false]);
  });

  it('a resource shows its kind glyph and word', () => {
    const of = (kind: 'file' | 'link' | 'voice') =>
      lines({ type: 'lesson_resource', resource_id: ID, lesson_id: ID, kind });
    expect([of('file'), of('link'), of('voice')].map((l) => [l.icon, l.detail])).toEqual([
      ['file', 'ملف'],
      ['link', 'رابط'],
      ['voice', 'صوت'],
    ]);
  });

  it('a meeting invite opens; its time, or «now» for an instant meeting', () => {
    const later = lines({ type: 'meeting_invite', meeting_id: ID, starts_at: AT });
    const now = lines({ type: 'meeting_invite', meeting_id: ID, starts_at: null });
    expect([later.detail, now.detail, later.opens, later.icon]).toEqual([
      'الموعد [18:00]',
      'الآن',
      true,
      'video',
    ]);
  });
  it('a reopen: its own line, nothing to decide or open', () => {
    expect(lines({ type: 'lesson_reopened', lesson_id: ID, reopen_id: ID })).toEqual({
      ...{ title: 'أُعيد فتحها', detail: null, icon: 'play', tone: 'success' },
      ...{ decides: false, opens: false },
    });
  });
});
