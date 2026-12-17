import type { ChannelCard, LessonResourceList } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { cardOpener, resourceUrlOf } from '../card-open';

const M = '33333333-3333-4333-8333-333333333333';
const L = '22222222-2222-4222-8222-222222222222';
const R = '44444444-4444-4444-8444-444444444444';
const NOW = '2026-12-17T16:00:00.000Z';

const openers = () => ({ meeting: vi.fn(), resource: vi.fn() });

describe('cardOpener: what a family chat card opens (docs/72 Part 7 items 6 and 8)', () => {
  it('a meeting invite opens its meeting', () => {
    const open = openers();
    cardOpener(open)({ type: 'meeting_invite', meeting_id: M, starts_at: null });
    expect(open.meeting).toHaveBeenCalledWith(M);
    expect(open.resource).not.toHaveBeenCalled();
  });

  it('a lesson resource opens that resource of its lesson', () => {
    const open = openers();
    cardOpener(open)({ type: 'lesson_resource', resource_id: R, lesson_id: L, kind: 'file' });
    expect(open.resource).toHaveBeenCalledWith({ lessonId: L, resourceId: R });
    expect(open.meeting).not.toHaveBeenCalled();
  });

  it('the lesson and request notices open nothing', () => {
    const open = openers();
    const cards: ChannelCard[] = [
      { type: 'lesson_started', lesson_id: L, ends_at: NOW },
      { type: 'lesson_ended', lesson_id: L, minutes: 30 },
      { type: 'reschedule_request', request_id: R, lesson_id: L, proposed_starts_at: NOW },
      { type: 'reschedule_answer', request_id: R, lesson_id: L, accepted: true, starts_at: NOW },
    ];
    cards.forEach(cardOpener(open));
    expect([open.meeting.mock.calls, open.resource.mock.calls]).toEqual([[], []]);
  });
});

describe('resourceUrlOf: the signed link of one resource in its lesson’s list', () => {
  const item = (id: string, url: string | null) => ({
    ...{ id, lesson_id: L, kind: 'file' as const, title: 'ورد', url, mime: null },
    ...{ size_bytes: null, duration_ms: null, created_at: NOW },
  });
  const list: LessonResourceList = { items: [item(M, 'https://x/a'), item(R, 'https://x/b')] };

  it('the link of the resource the card names', () => {
    expect(resourceUrlOf(list, R)).toBe('https://x/b');
  });

  it('null for a resource taken down or one with no link', () => {
    expect(resourceUrlOf(list, L)).toBeNull();
    expect(resourceUrlOf({ items: [item(R, null)] }, R)).toBeNull();
  });
});
