import { Global, Module } from '@nestjs/common';
import { LessonEvents } from './lesson-events';
import { PackageEvents } from './package-events';

/** Global: the lesson events and the package-paid event (PackageEvents). */
@Global()
@Module({ providers: [LessonEvents, PackageEvents], exports: [LessonEvents, PackageEvents] })
export class LessonEventsModule {}
