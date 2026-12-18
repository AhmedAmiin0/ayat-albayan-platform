import type { SignedUpload } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import { BUCKETS } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import { BooksSettings } from '@/modules/teaching/student-recordings/lesson-books/store';
import { exceedsMb, isPdfHead, PDF_MAGIC_BYTES } from './library.rules';
import type { FileRefusal } from './library.schemas';

const BUCKET = BUCKETS.lessonBooks;
const tooLarge = () => httpError(413, 'book_too_large');

/** A book's PDF in the lesson-books bucket: the signed PUT, then the check of what arrived. */
@Injectable()
export class BookUploadFiles {
  constructor(
    @Inject(StorageService) private readonly storage: StorageService,
    private readonly settings: BooksSettings,
  ) {}

  /** 413 book_too_large over books_max_mb; else a PUT for exactly this file. */
  async sign(input: { key: string; size: number }): Promise<SignedUpload> {
    await this.assertSize(input.size);
    const file = { size: input.size, mime: 'application/pdf' };
    return this.storage.signedUpload({ bucket: BUCKET, path: input.key, file });
  }

  /** Why the stored file may not render (the stored bytes decide), or null when it may. */
  async refusal(path: string | null): Promise<FileRefusal | null> {
    if (path === null) return 'missing';
    const ref = { bucket: BUCKET, path };
    const head = this.storage.head(ref, PDF_MAGIC_BYTES);
    const [info, bytes] = await Promise.all([this.storage.info(ref), head]);
    if (!info || !bytes) return 'missing';
    if (await this.oversize(info.size)) return 'tooLarge';
    return isPdfHead(bytes) ? null : 'notPdf';
  }

  private async assertSize(size: number): Promise<void> {
    if (await this.oversize(size)) throw tooLarge();
  }

  private async oversize(size: number): Promise<boolean> {
    const { books_max_mb: maxMb } = await this.settings.read();
    return exceedsMb(size, maxMb);
  }
}
