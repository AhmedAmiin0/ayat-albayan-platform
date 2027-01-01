import { Module } from '@nestjs/common';
import { BookLibraryModule } from './library';
import { BookPagesModule } from './later';
import { MeetingBooksModule } from './meeting';
import { BookRenderModule } from './render';
import { RoomBooksModule } from './room';

/**
 * Lesson books (docs/74): the admin's library, the render job and the live room's pages, a
 * lesson's and a meeting's (docs/82); the lesson's marked pages read after it (docs/78).
 */
@Module({
  imports: [
    ...[BookLibraryModule, BookRenderModule, RoomBooksModule],
    ...[MeetingBooksModule, BookPagesModule],
  ],
})
export class LessonBooksModule {}
