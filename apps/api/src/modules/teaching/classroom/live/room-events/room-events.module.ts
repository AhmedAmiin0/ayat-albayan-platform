import { Module } from '@nestjs/common';
import { RoomEventsController } from './room-events.controller';

/** The room pages' trace route: a log line per event, no database. */
@Module({ controllers: [RoomEventsController] })
export class RoomEventsModule {}
