import type { EventKind, EventOf } from '@ab/shared';
import type { EventHandler, EventHandlers, EventListener } from './event-handlers.types';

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
  'events.probe': fanOut('events.probe', listeners),
  'reschedule_request.created': fanOut('reschedule_request.created', listeners),
  'reschedule_request.answered': fanOut('reschedule_request.answered', listeners),
  'lesson_room.started': fanOut('lesson_room.started', listeners),
  'lesson_room.ended': fanOut('lesson_room.ended', listeners),
  'lesson_resource.added': fanOut('lesson_resource.added', listeners),
  'lesson.word_marks.saved': fanOut('lesson.word_marks.saved', listeners),
  'meeting_invite.created': fanOut('meeting_invite.created', listeners),
});

export const EVENT_HANDLER_MAP: EventHandlers = handlersOf([]);

export function runHandler<K extends EventKind>(
  handlers: EventHandlers,
  kind: K,
  event: EventOf<K>,
): Promise<void> {
  const handler: EventHandler<K> = handlers[kind];
  return handler(event);
}
