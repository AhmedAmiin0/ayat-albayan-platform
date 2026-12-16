import { describe, expect, it } from 'vitest';
import { aResource, LESSON } from './lesson-resource.builder';
import { wiredResources } from './wired.test-util';

/** An E.164 number anywhere in a text (docs/71 Part 2: a teacher never sees a phone). */
const PHONE_LIKE = /\+\d{8,15}/;

describe('lesson resources: the list', () => {
  it('signs every stored file in one call and keeps a link as it is', async () => {
    const w = wiredResources();
    const { items } = await w.reads.list(LESSON);
    expect(w.storage.signedDownloads).toHaveBeenCalledTimes(1);
    expect(items.map((i) => [i.kind, i.url])).toEqual([
      ['link', 'https://quran.com/67'],
      ['file', `https://s/${LESSON}/a.pdf?token=x`],
    ]);
  });

  it('still lists when signing fails: the file has no link', async () => {
    const w = wiredResources();
    w.storage.signedDownloads.mockRejectedValueOnce(new Error('down'));
    const { items } = await w.reads.list(LESSON);
    expect(items.map((i) => i.url)).toEqual(['https://quran.com/67', null]);
  });

  it('signs nothing for a page of links only', async () => {
    const w = wiredResources();
    w.repo.ofLesson.mockResolvedValueOnce([aResource().build()]);
    await w.reads.list(LESSON);
    expect(w.storage.signedDownloads).not.toHaveBeenCalled();
  });

  it('carries no storage path, creator, name or phone', async () => {
    const w = wiredResources();
    w.repo.ofLesson.mockResolvedValueOnce([
      aResource().build(),
      aResource().file().build(),
      aResource().voice().build(),
    ]);
    const text = JSON.stringify(await w.reads.list(LESSON));
    expect(text).not.toMatch(PHONE_LIKE);
    expect(text).not.toContain('storage_path');
    expect(text).not.toContain('created_by');
    expect(text).not.toContain('teacher_id');
  });
});
