import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { ClassroomSharedModule } from '@/modules/teaching/classroom';
import { PageSigner, RoomTokens } from '@/modules/teaching/student-recordings/lesson-books/room';
import { BooksStoreModule } from '@/modules/teaching/student-recordings/lesson-books/store';
import { MeetingBooksController } from './meeting-books.controller';
import { MeetingBooksService } from './meeting-books.service';
import { MeetingGate } from './meeting-gate';
import { MeetingPagesService } from './meeting-pages.service';

@Module({
  imports: [TeachersModule, ClassroomSharedModule, BooksStoreModule],
  controllers: [MeetingBooksController],
  providers: [MeetingBooksService, MeetingPagesService, MeetingGate, RoomTokens, PageSigner],
})
export class MeetingBooksModule {}
