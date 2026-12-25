import { PAPER_MAX_BYTES } from '@ab/shared';
import { InternalServerErrorException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { badRequest } from '@/common/http/errors';
import type { StorageService } from '@/common/storage/storage.service';
import { StaffPaperFiles } from '@/modules/people/staff/papers/files/staff-paper-files';
import type { StaffPapersRepo } from '@/modules/people/staff/papers/store';
import { FOREIGN_PATH, ID, PATH } from '@/modules/people/staff/papers/tests/staff-papers.rows';

const bytes = (text: string) => new TextEncoder().encode(text);
const PDF = bytes('%PDF-1.7 abc');
const HTML = bytes('<html><body>');
const SIGNED = { url: 'https://files.test/signed', expires_at: '2026-12-22T06:01:00.000Z' };
const FILE = { bucket: 'staff-papers', path: PATH };

/** `size: null` when nothing was uploaded. */
interface Stored {
  size: number | null;
  head: Uint8Array | null;
  onRow: boolean;
}
const GOOD: Stored = { size: 1000, head: PDF, onRow: false };

function filesOf(stored: Partial<Stored> = {}) {
  const { size, head, onRow } = { ...GOOD, ...stored };
  const info = size === null ? null : { size, contentType: 'application/pdf' };
  const storage = {
    signedUpload: vi.fn<StorageService['signedUpload']>(),
    signedDownload: vi.fn<StorageService['signedDownload']>(async () => SIGNED),
    info: vi.fn<StorageService['info']>(async () => info),
    head: vi.fn<StorageService['head']>(async () => head),
    removeEverywhere: vi.fn<StorageService['removeEverywhere']>(async () => undefined),
  };
  const papers = { holdsFile: vi.fn<StaffPapersRepo['holdsFile']>(async () => onRow) };
  const files = new StaffPaperFiles(
    storage as unknown as StorageService,
    papers as unknown as StaffPapersRepo,
  );
  const record = vi.fn(async () => ID.paper);
  const take = (path: string = PATH) => files.take({ memberId: ID.member, path }, record);
  return { files, storage, papers, record, take };
}

const refusal = (code: string) => ({ status: 400, response: { code } });

describe('StaffPaperFiles: where a file goes and comes from', () => {
  it('signs a slot in the member’s own folder for exactly this file', async () => {
    const { files, storage } = filesOf();
    await files.slot(ID.member, { mime: 'image/png', size: 5 });
    const [slot] = storage.signedUpload.mock.calls[0] ?? [];
    expect(slot).toMatchObject({ bucket: 'staff-papers', file: { mime: 'image/png', size: 5 } });
    expect(slot?.path).toMatch(new RegExp(`^${ID.member}/[0-9a-f-]{36}\\.png$`));
  });

  it('gives an address that lives 60 seconds and whose answer nobody keeps', async () => {
    const { files, storage } = filesOf();
    expect(await files.address(PATH)).toBe('https://files.test/signed');
    expect(storage.signedDownload).toHaveBeenCalledWith({ ...FILE, seconds: 60, noStore: true });
  });
});

describe('StaffPaperFiles.take: the first bytes decide', () => {
  it('records a file by its content, whatever its name says', async () => {
    const { take, record, storage } = filesOf({ head: bytes('RIFF1234WEBP') });
    expect(await take()).toBe(ID.paper);
    expect(record).toHaveBeenCalledWith({ path: PATH, mime: 'image/webp', size: 1000 });
    expect(storage.removeEverywhere).not.toHaveBeenCalled();
  });

  it.each([
    ['a page that calls itself a PDF', { head: HTML }, 'paper_type'],
    ['an empty file', { size: 0, head: new Uint8Array() }, 'paper_type'],
    ['a file over 10 MB', { size: PAPER_MAX_BYTES + 1 }, 'paper_too_large'],
  ])('refuses %s and removes it at once', async (_label, stored, code) => {
    const { take, record, storage } = filesOf(stored);
    await expect(take()).rejects.toMatchObject(refusal(code));
    expect(record).not.toHaveBeenCalled();
    expect(storage.removeEverywhere).toHaveBeenCalledExactlyOnceWith(FILE);
  });

  it('refuses the paper the same way when the removal fails', async () => {
    const { take, storage } = filesOf({ head: HTML });
    storage.removeEverywhere.mockRejectedValue(new Error('store down'));
    await expect(take()).rejects.toMatchObject(refusal('paper_type'));
  });

  it.each([
    ['nothing was uploaded', { size: null, head: null }],
    ['its first bytes cannot be read', { head: null }],
  ])('refuses a path when %s, and removes nothing', async (_label, stored) => {
    const { take, record, storage } = filesOf(stored);
    await expect(take()).rejects.toMatchObject(refusal('paper_not_uploaded'));
    expect(record).not.toHaveBeenCalled();
    expect(storage.removeEverywhere).not.toHaveBeenCalled();
  });
});

describe('StaffPaperFiles.take: only a file of this member, once', () => {
  it.each([
    ['another member’s', FOREIGN_PATH],
    ['another member’s in the other store', `minio:${FOREIGN_PATH}`],
    ['a path up and over', `${ID.member}/../${FOREIGN_PATH}`],
    ['a folder below', `${ID.member}/x/11111111-1111-4111-8111-111111111111.pdf`],
    ['a name no slot was signed for', `${ID.member}/passport.pdf`],
    ['a kind no slot was signed for', `${ID.member}/11111111-1111-4111-8111-111111111111.html`],
    ['a marker twice', `minio:minio:${PATH}`],
  ])('refuses %s path before it reads or removes anything', async (_label, path) => {
    const { take, record, papers, storage } = filesOf();
    await expect(take(path)).rejects.toMatchObject(refusal('paper_not_uploaded'));
    expect(record).not.toHaveBeenCalled();
    expect(papers.holdsFile).not.toHaveBeenCalled();
    for (const asked of [storage.info, storage.head, storage.removeEverywhere])
      expect(asked).not.toHaveBeenCalled();
  });

  it('refuses a file that already is a paper, and leaves it where it is', async () => {
    const { take, record, storage } = filesOf({ onRow: true });
    await expect(take()).rejects.toMatchObject(refusal('paper_not_uploaded'));
    expect(record).not.toHaveBeenCalled();
    expect(storage.removeEverywhere).not.toHaveBeenCalled();
  });
});

describe('StaffPaperFiles.take: a paper that is not written', () => {
  it('removes the file when the paper is refused', async () => {
    const { take, record, storage } = filesOf();
    record.mockRejectedValue(badRequest('paper_kind_off'));
    await expect(take()).rejects.toMatchObject(refusal('paper_kind_off'));
    expect(storage.removeEverywhere).toHaveBeenCalledExactlyOnceWith(FILE);
  });

  it('keeps the file when somebody else’s request made it a paper meanwhile', async () => {
    const { take, record, papers, storage } = filesOf();
    papers.holdsFile.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    record.mockRejectedValue(badRequest('paper_not_uploaded'));
    await expect(take()).rejects.toMatchObject(refusal('paper_not_uploaded'));
    expect(storage.removeEverywhere).not.toHaveBeenCalled();
  });

  it.each([new Error('connection lost'), new InternalServerErrorException('connection lost')])(
    'keeps the file when nobody can tell whether the paper was written (%s)',
    async (failure) => {
      const { take, record, storage } = filesOf();
      record.mockRejectedValue(failure);
      await expect(take()).rejects.toThrow('connection lost');
      expect(storage.removeEverywhere).not.toHaveBeenCalled();
    },
  );
});
