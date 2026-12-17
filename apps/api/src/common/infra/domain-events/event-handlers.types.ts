import type { EventKind, EventOf } from '@ab/shared';

/** Must be idempotent by event.id: a delivery repeats after a crash between handler and finish. */
export type EventHandler<K extends EventKind> = (event: EventOf<K>) => Promise<void>;

/** One handler per catalogued kind: a new kind does not compile until it has one. */
export type EventHandlers = { readonly [K in EventKind]: EventHandler<K> };

/** A feature module's reactions (x.listener.ts): the kinds it cares about. */
export type EventListener = { readonly [K in EventKind]?: EventHandler<K> };

/** What the handlers act on, injected by EventsModule. */
export interface EventHandlerDeps {
  /** The API's cached current price version: dropped when a new one is published. */
  prices: { reset(): void };
}
