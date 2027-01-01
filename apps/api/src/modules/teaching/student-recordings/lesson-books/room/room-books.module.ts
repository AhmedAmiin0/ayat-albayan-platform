import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { ClassroomSharedModule } from '@/modules/teaching/classroom';
import { BooksStoreModule } from '@/modules/teaching/student-recordings/lesson-books/store';
import { PageSigner } from './page-signer';
import { RoomGate } from './room-gate';
import { RoomBooksController } from './room-books.controller';
import { BookPagesService, RoomBooksService } from './room-books.service';
import { RoomTextService } from './room-text.service';
import { RoomTokens } from './room-tokens';

@Module({
  imports: [TeachersModule, ClassroomSharedModule, BooksStoreModule],
  controllers: [RoomBooksController],
  providers: [
    ...[RoomBooksService, BookPagesService, RoomTextService],
    ...[RoomGate, RoomTokens, PageSigner],
  ],
})
export class RoomBooksModule {}
