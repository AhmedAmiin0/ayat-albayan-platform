import type { SignedUpload, StaffPaperError, StaffPaperUpload } from '@ab/shared';
import { HttpException, Injectable } from '@nestjs/common';
import { badRequest } from '@/common/http/errors';
import { orFallback } from '@/common/infra/errors';
import { SNIFF_BYTES } from '@/common/storage/file-sniff';
import { BUCKETS, uploadName } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import { StaffPapersRepo } from '@/modules/people/staff/papers/store';
import { checkedFile } from './checked-file';
import type { RecordPaper, SentFile } from './files.types';
import { isOwnPath } from './own-path';

/** docs/81-hr.md §6: long enough to open the paper once, too short to pass the address on. */
const ADDRESS_SECONDS = 60;
const NOT_UPLOADED: StaffPaperError = 'paper_not_uploaded';

const refFor = (path: string) => ({ bucket: BUCKETS.staffPapers, path });
/** Refused for certain; after any other failure the paper may have been written. */
const isRefusal = (e: unknown): boolean => e instanceof HttpException && e.getStatus() < 500;

/** The files of the papers: private, a folder a member, and never one without a paper. */
@Injectable()
export class StaffPaperFiles {
  constructor(
    private readonly storage: StorageService,
    private readonly papers: StaffPapersRepo,
  ) {}

  slot(memberId: string, file: StaffPaperUpload): Promise<SignedUpload> {
    const path = `${memberId}/${uploadName(file.mime)}`;
    return this.storage.signedUpload({ ...refFor(path), file });
  }

  /** Reads what was sent and records it; what is refused is removed at once. */
  async take<T>(sent: SentFile, record: RecordPaper<T>): Promise<T> {
    const isFree = isOwnPath(sent) && !(await this.papers.holdsFile(sent.path));
    if (!isFree) throw badRequest(NOT_UPLOADED);
    const file = await this.uploaded(sent.path);
    try {
      return await record(checkedFile(file));
    } catch (e) {
      if (isRefusal(e)) await orFallback(this.dropUnused(sent.path), undefined, 'paper removal');
      throw e;
    }
  }

  async address(path: string): Promise<string> {
    const ref = { ...refFor(path), seconds: ADDRESS_SECONDS, noStore: true };
    return (await this.storage.signedDownload(ref)).url;
  }

  async isThere(path: string): Promise<boolean> {
    return (await this.storage.info(refFor(path))) !== null;
  }

  /** Throws when a store does not confirm it: a second copy is never left without a word. */
  remove(path: string): Promise<void> {
    return this.storage.removeEverywhere(refFor(path));
  }

  private async uploaded(path: string) {
    const ref = refFor(path);
    const [info, head] = await Promise.all([
      this.storage.info(ref),
      this.storage.head(ref, SNIFF_BYTES),
    ]);
    if (info === null || head === null) throw badRequest(NOT_UPLOADED);
    return { path, size: info.size, head };
  }

  /** Two requests may send one file: the one that lost must not take the winner's. */
  private async dropUnused(path: string): Promise<void> {
    if (!(await this.papers.holdsFile(path))) await this.remove(path);
  }
}
