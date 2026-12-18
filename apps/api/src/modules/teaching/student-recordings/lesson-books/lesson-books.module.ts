import { Module } from '@nestjs/common';
import { BookLibraryModule } from './library';
import { BookRenderModule } from './render';
import { RoomBooksModule } from './room';

/** Lesson books (docs/74): the admin's library, the render job and the live room's pages. */
@Module({ imports: [BookLibraryModule, BookRenderModule, RoomBooksModule] })
export class LessonBooksModule {}
