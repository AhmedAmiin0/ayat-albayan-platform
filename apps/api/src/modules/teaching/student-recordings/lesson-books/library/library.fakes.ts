// Test fixtures and HTTP harness of the library routes (test-only, excluded by *.fakes.ts).
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { featureRoot } from '@/common/infra/test-root';
import { StorageService } from '@/common/storage/storage.service';
import { TeachersRepo } from '@/modules/people/teachers';
import { BookRenderJob } from '@/modules/teaching/student-recordings/lesson-books/render';
import {
  BooksRepo,
  BookTextsRepo,
  BooksSettings,
  type BookRow,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import {
  aBook,
  aTypedBook,
  TEACHER_OF,
} from '@/modules/teaching/student-recordings/lesson-books/testing';
import type { TypedBook } from '@ab/shared';
import { bootBooks } from '@/modules/teaching/student-recordings/lesson-books/testing/book-boot.fakes';
import { BookLibraryModule } from './library.module';

const PDF_HEAD = new TextEncoder().encode('%PDF-');

function fakes() {
  const book = aBook().build();
  const repo = {
    list: vi.fn(async (): Promise<BookRow[]> => [book]),
    byId: vi.fn(async (): Promise<BookRow | null> => book),
    create: vi.fn(async (): Promise<BookRow> => book),
    patch: vi.fn(async (): Promise<BookRow | null> => book),
    queueUploaded: vi.fn(async (): Promise<BookRow | null> => book),
    requeueFailed: vi.fn(async (): Promise<BookRow | null> => book),
    assign: vi.fn(async () => undefined),
    failWaiting: vi.fn(async () => undefined),
  };
  const storage = {
    signedUpload: vi.fn(async (slot: { bucket: string; path: string }) => ({
      bucket: slot.bucket,
      path: `minio:${slot.path}`,
      token: 'tok',
      signed_url: 'https://files.test/put',
    })),
    info: vi.fn(async () => ({ size: 1000, contentType: 'application/pdf' })),
    head: vi.fn(async (): Promise<Uint8Array | null> => PDF_HEAD),
  };
  const teachers = { idByProfile: vi.fn(async (id: string) => TEACHER_OF[id] ?? null) };
  const settings = { read: vi.fn(async () => ({ books_max_mb: 60, books_max_pages: 400 })) };
  const job = { kick: vi.fn(async () => undefined) };
  const texts = { text: vi.fn(async (): Promise<TypedBook | null> => aTypedBook()) };
  return { repo, storage, teachers, settings, job, texts };
}

export async function libraryApp() {
  const f = fakes();
  const builder = Test.createTestingModule({ imports: [featureRoot(BookLibraryModule)] })
    .overrideProvider(BooksRepo)
    .useValue(f.repo)
    .overrideProvider(StorageService)
    .useValue(f.storage)
    .overrideProvider(TeachersRepo)
    .useValue(f.teachers)
    .overrideProvider(BooksSettings)
    .useValue(f.settings)
    .overrideProvider(BookRenderJob)
    .useValue(f.job)
    .overrideProvider(BookTextsRepo)
    .useValue(f.texts);
  return { ...(await bootBooks(builder)), ...f };
}
