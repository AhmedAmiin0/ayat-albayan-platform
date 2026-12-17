import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { BookRenderModule } from '@/modules/teaching/student-recordings/lesson-books/render';
import { BooksStoreModule } from '@/modules/teaching/student-recordings/lesson-books/store';
import { BookUploadFiles } from './book-upload.files';
import { BookUploadService } from './book-upload.service';
import { LibraryController } from './library.controller';
import { LibraryService } from './library.service';

@Module({
  imports: [TeachersModule, BooksStoreModule, BookRenderModule],
  controllers: [LibraryController],
  providers: [LibraryService, BookUploadService, BookUploadFiles],
})
export class BookLibraryModule {}
