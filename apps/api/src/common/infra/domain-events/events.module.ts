import { Global, Module } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { DomainEventsJob } from './domain-events.job';
import { EventListeners } from './event-listeners';
import { EventListenersModule } from './event-listeners.module';
import { transportFor } from './event-transport.registry';
import { EVENT_HANDLERS, EVENT_TRANSPORT } from './events.tokens';
import { DomainEventsRepo } from './outbox/domain-events.repo';

/** Global: any feature module injects EventListeners to register its x.listener.ts. */
@Global()
@Module({
  imports: [EventListenersModule],
  providers: [
    DomainEventsRepo,
    {
      provide: EVENT_HANDLERS,
      inject: [EventListeners],
      useFactory: (listeners: EventListeners) => listeners.handlers(),
    },
    {
      provide: EVENT_TRANSPORT,
      inject: [DomainEventsRepo],
      useFactory: (outbox: DomainEventsRepo) =>
        transportFor(loadEnv().EVENTS_TRANSPORT, { outbox }),
    },
    DomainEventsJob,
  ],
  exports: [EventListenersModule],
})
export class EventsModule {}
