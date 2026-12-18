import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { ClassroomSharedModule } from '@/modules/teaching/classroom';
import { PageSigner } from '@/modules/teaching/student-recordings/lesson-books/room';
import { BookPagesController } from './book-pages.controller';
import { BookPagesRepo } from './book-pages.repo';
import { BookPagesService } from './book-pages.service';

/** docs/78 Part 1 «Later view»: the lesson's marked pages for its teacher, admin and family. */
@Module({
  imports: [TeachersModule, ClassroomSharedModule],
  controllers: [BookPagesController],
  providers: [BookPagesRepo, BookPagesService, PageSigner],
})
export class BookPagesModule {}
