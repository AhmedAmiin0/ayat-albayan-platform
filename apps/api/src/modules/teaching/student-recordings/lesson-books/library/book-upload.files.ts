import type { SignedUpload } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { badRequest, httpError } from '@/common/http/errors';
import { BUCKETS } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import { BooksSettings } from '@/modules/teaching/student-recordings/lesson-books/store';
import { exceedsMb, isPdfHead, PDF_MAGIC_BYTES } from './library.rules';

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

  /** 400 book_not_uploaded, 413 book_too_large, 400 book_not_pdf: the stored bytes decide. */
  async verify(path: string): Promise<void> {
    const ref = { bucket: BUCKET, path };
    const head = this.storage.head(ref, PDF_MAGIC_BYTES);
    const [info, bytes] = await Promise.all([this.storage.info(ref), head]);
    if (!info || !bytes) throw badRequest('book_not_uploaded');
    await this.assertSize(info.size);
    if (!isPdfHead(bytes)) throw badRequest('book_not_pdf');
  }

  private async assertSize(size: number): Promise<void> {
    const { books_max_mb: maxMb } = await this.settings.read();
    if (exceedsMb(size, maxMb)) throw tooLarge();
  }
}
