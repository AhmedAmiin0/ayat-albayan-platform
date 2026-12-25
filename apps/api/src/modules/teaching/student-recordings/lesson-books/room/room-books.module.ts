import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { ClassroomSharedModule } from '@/modules/teaching/classroom';
import { BooksStoreModule } from '@/modules/teaching/student-recordings/lesson-books/store';
import { PageSigner } from './page-signer';
import { RoomCaller } from './room-caller';
import { RoomGate } from './room-gate';
import { RoomBooksController } from './room-books.controller';
import { BookPagesService, RoomBooksService } from './room-books.service';
import { RoomTextService } from './room-text.service';

@Module({
  imports: [TeachersModule, ClassroomSharedModule, BooksStoreModule],
  controllers: [RoomBooksController],
  providers: [
    ...[RoomBooksService, BookPagesService, RoomTextService, PageSigner],
    ...[RoomCaller, RoomGate],
  ],
})
export class RoomBooksModule {}
