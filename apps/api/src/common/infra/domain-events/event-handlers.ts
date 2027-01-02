import type { EventKind, EventOf } from '@ab/shared';
import type {
  EventHandler,
  EventHandlerDeps,
  EventHandlers,
  EventListener,
} from './event-handlers.types';
import type { EventListeners } from './event-listeners';

/** Runs every registered listener of `kind` one after the other; none is a no-op. */
const fanOut =
  <K extends EventKind>(kind: K, listeners: readonly EventListener[]): EventHandler<K> =>
  (event) =>
    listeners.reduce<Promise<void>>(
      (prev, l) => prev.then(() => l[kind]?.(event)),
      Promise.resolve(),
    );

/**
 * One handler per catalogued kind (a new kind does not compile until it is listed here); each
 * fans out to the listeners the feature modules registered, read at delivery time.
 */
export const handlersOf = (listeners: readonly EventListener[]): EventHandlers => ({
  'pricing.price_list_published': fanOut('pricing.price_list_published', listeners),
  'events.probe': fanOut('events.probe', listeners),
  'reschedule_request.created': fanOut('reschedule_request.created', listeners),
  'reschedule_request.answered': fanOut('reschedule_request.answered', listeners),
  'lesson_room.started': fanOut('lesson_room.started', listeners),
  'lesson_room.ended': fanOut('lesson_room.ended', listeners),
  'lesson_room.reopened': fanOut('lesson_room.reopened', listeners),
  'lesson_resource.added': fanOut('lesson_resource.added', listeners),
  'lesson.word_marks.saved': fanOut('lesson.word_marks.saved', listeners),
  'lesson.page_marks.saved': fanOut('lesson.page_marks.saved', listeners),
  'lesson_book.updated': fanOut('lesson_book.updated', listeners),
  'meeting_invite.created': fanOut('meeting_invite.created', listeners),
  'meeting.changed': fanOut('meeting.changed', listeners),
  'lesson_ring.updated': fanOut('lesson_ring.updated', listeners),
  'conversation.assigned': fanOut('conversation.assigned', listeners),
  'conversation.status_changed': fanOut('conversation.status_changed', listeners),
  'conversation.note_added': fanOut('conversation.note_added', listeners),
  'contact.updated': fanOut('contact.updated', listeners),
  'contact.tag_added': fanOut('contact.tag_added', listeners),
  'contact.tag_removed': fanOut('contact.tag_removed', listeners),
  'contact.merged': fanOut('contact.merged', listeners),
  'contact.import_finished': fanOut('contact.import_finished', listeners),
  'app.min_build_raised': fanOut('app.min_build_raised', listeners),
  'work_item.failed': fanOut('work_item.failed', listeners),
  'gender_rule.changed': fanOut('gender_rule.changed', listeners),
  'staff_member.changed': fanOut('staff_member.changed', listeners),
  'staff_paper.changed': fanOut('staff_paper.changed', listeners),
  'lesson.stand_in_set': fanOut('lesson.stand_in_set', listeners),
});

export function eventHandlerMap(
  listeners: EventListeners,
  { prices }: EventHandlerDeps,
): EventHandlers {
  listeners.register({
    'pricing.price_list_published': () => {
      prices.reset();
      return Promise.resolve();
    },
  });
  return listeners.handlers();
}

export function runHandler<K extends EventKind>(
  handlers: EventHandlers,
  kind: K,
  event: EventOf<K>,
): Promise<void> {
  const handler: EventHandler<K> = handlers[kind];
  return handler(event);
}
