import { Module } from '@nestjs/common';
import { BooksStoreModule } from '@/modules/teaching/student-recordings/lesson-books/store';
import { BOOK_SANDBOX } from './book-sandbox.port';
import { SocketBookSandbox } from './book-sandbox.socket.adapter';
import { BookRenderer } from './book-renderer';
import { BookRenderJob } from './book-render.job';
import { RenderRepo } from './render.repo';

/** The books.render job and the sandbox it asks (StorageService comes from a global module). */
@Module({
  imports: [BooksStoreModule],
  providers: [
    RenderRepo,
    BookRenderer,
    BookRenderJob,
    { provide: BOOK_SANDBOX, useClass: SocketBookSandbox },
  ],
  exports: [BookRenderJob],
})
export class BookRenderModule {}
