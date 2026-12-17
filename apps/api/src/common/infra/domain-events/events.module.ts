import { Global, Module } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { PriceTables, PriceTablesModule } from '@/modules/finance/price-lists';
import { DomainEventsJob } from './domain-events.job';
import { eventHandlerMap } from './event-handlers';
import { EventListeners } from './event-listeners';
import { EventListenersModule } from './event-listeners.module';
import { transportFor } from './event-transport.registry';
import { EVENT_HANDLERS, EVENT_TRANSPORT } from './events.tokens';
import { DomainEventsRepo } from './outbox/domain-events.repo';

/** Global: any feature module injects EventListeners to register its x.listener.ts. */
@Global()
@Module({
  imports: [EventListenersModule, PriceTablesModule],
  providers: [
    DomainEventsRepo,
    {
      provide: EVENT_HANDLERS,
      inject: [EventListeners, PriceTables],
      useFactory: (listeners: EventListeners, prices: PriceTables) =>
        eventHandlerMap(listeners, { prices }),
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
