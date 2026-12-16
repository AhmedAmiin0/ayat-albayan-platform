import { Global, Module } from '@nestjs/common';
import { EventListeners } from './event-listeners';

/**
 * The listener registry alone, global: feature modules register into it in every app root,
 * including the test roots, which never start the outbox delivery of EventsModule.
 */
@Global()
@Module({ providers: [EventListeners], exports: [EventListeners] })
export class EventListenersModule {}
