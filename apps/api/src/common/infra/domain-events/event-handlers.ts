import type { EventKind, EventOf } from '@ab/shared';
import type { EventHandler, EventHandlerDeps, EventHandlers } from './event-handlers.types';

/** The handlers reach Nest providers through `deps`; EventsModule injects them. */
export function eventHandlerMap({ prices }: EventHandlerDeps): EventHandlers {
  return {
    'events.probe': () => Promise.resolve(),
    'pricing.price_list_published': () => {
      prices.reset();
      return Promise.resolve();
    },
  };
}

export function runHandler<K extends EventKind>(
  handlers: EventHandlers,
  kind: K,
  event: EventOf<K>,
): Promise<void> {
  const handler: EventHandler<K> = handlers[kind];
  return handler(event);
}
