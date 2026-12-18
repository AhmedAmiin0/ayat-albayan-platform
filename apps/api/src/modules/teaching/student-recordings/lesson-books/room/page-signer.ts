import {
  bookManifestSchema,
  type BookManifest,
  type BookPages,
  type SignedBookPage,
} from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { badRequest } from '@/common/http/errors';
import { BUCKETS } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import {
  bookFiles,
  type ReadyBook,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import { pageRange } from './room.rules';

const BUCKET = BUCKETS.lessonBooks;
/** docs/74: page links live 10 minutes; a page key never changes, so clients cache by version. */
const SIGNED_S = 600;
/** Manifests kept per process; a version's manifest never changes. */
const MANIFESTS_MAX = 64;

const broken = (what: string): never => {
  throw new Error(`lesson book ${what}`);
};

const signed = (urls: Map<string, string>, path: string): string =>
  urls.get(path) ?? broken(`page not signable: ${path}`);

const sizeOf = (manifest: BookManifest, page: number) =>
  manifest.pages[page - 1] ?? broken(`manifest has no page ${page}`);

/** Signs a ready book's pages and thumbnails, each with its size from the version's manifest. */
@Injectable()
export class PageSigner {
  private readonly manifests = new Map<string, BookManifest>();

  constructor(@Inject(StorageService) private readonly storage: StorageService) {}

  /** 400 book_page_out_of_range when `from` is past the last page. */
  async sign(book: ReadyBook, input: { from: number; to: number; now: Date }): Promise<BookPages> {
    const pages = pageRange(input, book.pageCount);
    if (!pages) throw badRequest('book_page_out_of_range');
    const head = { book_id: book.id, version: book.version, page_count: book.pageCount };
    return { ...head, ...(await this.signPages(book, { pages, now: input.now })) };
  }

  /** These pages of the book, in the order asked; a page past the last one is left out. */
  async signPages(
    book: ReadyBook,
    input: { pages: readonly number[]; now: Date },
  ): Promise<{ pages: SignedBookPage[]; expires_at: string }> {
    const pages = input.pages.filter((p) => p >= 1 && p <= book.pageCount);
    const files = bookFiles(book.filesPath);
    const manifest = await this.manifest(book);
    const paths = [...pages.map(files.page), ...pages.map(files.thumb)];
    const urls = await this.storage.signedDownloads({ bucket: BUCKET, paths, seconds: SIGNED_S });
    const signedPages = pages.map((page) => ({
      page,
      url: signed(urls, files.page(page)),
      thumb_url: signed(urls, files.thumb(page)),
      ...sizeOf(manifest, page),
    }));
    const expires_at = new Date(input.now.getTime() + SIGNED_S * 1000).toISOString();
    return { pages: signedPages, expires_at };
  }

  private async manifest(book: ReadyBook): Promise<BookManifest> {
    const key = `${book.id}:${book.version}`;
    const known = this.manifests.get(key);
    if (known) return known;
    const path = bookFiles(book.filesPath).manifest;
    const bytes = (await this.storage.download({ bucket: BUCKET, path })) ?? broken('no manifest');
    const manifest = bookManifestSchema.parse(await new Response(bytes).json());
    if (manifest.version !== book.version) broken(`manifest of another version: ${key}`);
    if (this.manifests.size >= MANIFESTS_MAX) this.manifests.clear();
    this.manifests.set(key, manifest);
    return manifest;
  }
}
