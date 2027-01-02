import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const OTHER = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const AT = '2026-12-18T08:00:00.000+00:00';

const event = (kind: string, payload: Record<string, unknown>) =>
  parseDomainEvent({ id: ID, kind, payload, occurred_at: AT });

describe('lesson flow events (docs/72 Part 7)', () => {
  it.each([
    ['reschedule_request.created', { request_id: ID, lesson_id: OTHER }],
    ['reschedule_request.answered', { request_id: ID, lesson_id: OTHER, accepted: true }],
    ['lesson_room.started', { lesson_id: ID }],
    ['lesson_room.ended', { lesson_id: ID }],
    ['lesson_room.reopened', { lesson_id: ID }],
    ['lesson_resource.added', { resource_id: ID, lesson_id: OTHER }],
    ['meeting_invite.created', { invitee_id: ID, meeting_id: OTHER }],
    ['meeting.changed', { meeting_id: ID }],
  ])('reads %s with ids only', (kind, payload) => {
    expect(event(kind, payload).ok).toBe(true);
  });

  it.each([
    ['a request without its lesson', 'reschedule_request.created', { request_id: ID }],
    ['an answer without its outcome', 'reschedule_request.answered', { request_id: ID, lesson_id: ID }],
    ['a start with a name beside the id', 'lesson_room.started', { lesson_id: ID, name: 'x' }],
    ['a reopen without its lesson', 'lesson_room.reopened', {}],
    ['a resource with its file name', 'lesson_resource.added', {
      resource_id: ID, lesson_id: OTHER, file_name: 'a.pdf' }],
    ['a changed meeting with its title', 'meeting.changed', { meeting_id: ID, title: 'x' }],
    ['an invite with the phone', 'meeting_invite.created', {
      invitee_id: ID, meeting_id: OTHER, phone: '+966500000000' }],
  ])('refuses %s', (_label, kind, payload) => {
    expect(event(kind, payload).ok).toBe(false);
  });

  it('catalogues every lesson flow kind', () => {
    expect(EVENT_KINDS).toEqual([
      'events.probe',
      'reschedule_request.created',
      'reschedule_request.answered',
      'lesson_room.started',
      'lesson_room.ended',
      'lesson_room.reopened',
      'lesson_resource.added',
      'lesson.word_marks.saved',
      'lesson.page_marks.saved',
      'lesson_book.updated',
      'meeting_invite.created',
      'meeting.changed',
      'lesson_ring.updated',
      'pricing.price_list_published',
      'conversation.assigned',
      'conversation.status_changed',
      'conversation.note_added',
      'contact.updated',
      'contact.tag_added',
      'contact.tag_removed',
      'contact.merged',
      'contact.import_finished',
      'app.min_build_raised',
      'work_item.failed',
      'gender_rule.changed',
      'staff_member.changed',
      'staff_paper.changed',
      'lesson.stand_in_set',
    ]);
  });
});
