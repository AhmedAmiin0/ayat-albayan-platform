import { Injectable } from '@nestjs/common';
import { handlersOf } from './event-handlers';
import type { EventHandlers, EventListener } from './event-handlers.types';

/** Feature listeners register here on module init; the delivery reads them per event. */
@Injectable()
export class EventListeners {
  private readonly listeners: EventListener[] = [];

  register(listener: EventListener): void {
    this.listeners.push(listener);
  }

  handlers(): EventHandlers {
    return handlersOf(this.listeners);
  }
}
