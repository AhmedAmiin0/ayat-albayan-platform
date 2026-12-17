import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { StoredObject } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.types';
import { aResource, LESSON, OTHER_TEACHER, RESOURCE, TEACHER } from './lesson-resource.builder';
import { wiredResources } from './wired.test-util';

const file = {
  kind: 'file' as const,
  name: 'sheet.pdf',
  mime: 'application/pdf' as const,
  size: 900,
  path: `${LESSON}/0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b.pdf`,
};
const create = (
  body: Parameters<ReturnType<typeof wiredResources>['service']['create']>[0]['body'],
) => ({ user: TEACHER, lessonId: LESSON, body });

describe('lesson resources: upload slot', () => {
  it('signs {lesson_id}/{uuid}.{ext} in the lesson-resources bucket', async () => {
    const w = wiredResources();
    const upload = { kind: 'voice' as const, mime: 'audio/mp4' as const, size: 10 };
    const slot = await w.service.uploadUrl({ user: TEACHER, lessonId: LESSON, file: upload });
    expect(slot.bucket).toBe('lesson-resources');
    expect(slot.path).toMatch(new RegExp(`^${LESSON}/[0-9a-f-]{36}\\.m4a$`));
  });

  it('signs nothing for another teacher', async () => {
    const w = wiredResources();
    const upload = { kind: 'file' as const, mime: 'application/pdf' as const, size: 10 };
    const call = w.service.uploadUrl({ user: OTHER_TEACHER, lessonId: LESSON, file: upload });
    await expect(call).rejects.toBeInstanceOf(ForbiddenException);
    expect(w.storage.signedUpload).not.toHaveBeenCalled();
  });
});

describe('lesson resources: create', () => {
  it('stores a link at once, with no object check', async () => {
    const w = wiredResources();
    const view = await w.service.create(create({ kind: 'link', title: 'ت', url: 'https://x.org' }));
    expect(w.storage.info).not.toHaveBeenCalled();
    expect(w.repo.insert).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'link', url: 'https://x.org', lesson_id: LESSON }),
    );
    expect(view.url).toBe('https://x.org');
  });

  it('stores a checked file under its cleaned name, with a signed link', async () => {
    const w = wiredResources();
    const view = await w.service.create(create(file));
    expect(w.repo.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'file',
        title: 'sheet',
        storage_path: file.path,
        teacher_id: 'T1',
        created_by: TEACHER.id,
      }),
    );
    expect(view.url).toContain('https://s/');
    expect(view).not.toHaveProperty('storage_path');
  });

  it('stores a MinIO upload (the «minio:» marked path) of this lesson', async () => {
    const w = wiredResources();
    const path = `minio:${file.path}`;
    await w.service.create(create({ ...file, path }));
    expect(w.storage.info).toHaveBeenCalledWith({ bucket: 'lesson-resources', path });
    expect(w.repo.insert).toHaveBeenCalledWith(expect.objectContaining({ storage_path: path }));
  });

  const cases: [string, Partial<typeof file>, StoredObject | undefined][] = [
    ['outside the lesson folder', { path: 'other-lesson/a.pdf' }, undefined],
    ['in another lesson folder in MinIO', { path: 'minio:other-lesson/a.pdf' }, undefined],
    ['behind a doubled MinIO marker', { path: `minio:minio:${file.path}` }, undefined],
    ['never uploaded', {}, null],
    ['of another type', {}, { size: 900, contentType: 'image/png' }],
    ['of another size', {}, { size: 901, contentType: 'application/pdf' }],
    ['under another extension', { path: `${LESSON}/a.png` }, undefined],
  ];
  it.each(cases)('refuses a file %s with 400 resource_path', async (_why, over, stored) => {
    const w = wiredResources();
    if (stored !== undefined) w.storage.info.mockResolvedValueOnce(stored);
    const call = w.service.create(create({ ...file, ...over }));
    await expect(call).rejects.toBeInstanceOf(BadRequestException);
    expect(w.repo.insert).not.toHaveBeenCalled();
  });

  it('counts a store failure as no object', async () => {
    const w = wiredResources();
    w.storage.info.mockRejectedValueOnce(new Error('down'));
    await expect(w.service.create(create(file))).rejects.toBeInstanceOf(BadRequestException);
  });

  it('writes nothing on another teacher’s lesson', async () => {
    const w = wiredResources();
    const call = w.service.create({ ...create(file), user: OTHER_TEACHER });
    await expect(call).rejects.toBeInstanceOf(ForbiddenException);
    expect(w.repo.insert).not.toHaveBeenCalled();
  });
});

describe('lesson resources: remove', () => {
  it('soft deletes the row, then removes the object', async () => {
    const w = wiredResources();
    await w.service.remove({ user: TEACHER, resourceId: RESOURCE });
    expect(w.repo.remove).toHaveBeenCalledWith(expect.objectContaining({ id: RESOURCE }));
    expect(w.storage.remove).toHaveBeenCalledWith({
      bucket: 'lesson-resources',
      path: `${LESSON}/a.pdf`,
    });
  });

  it('removes no object for a link and does nothing on a repeat', async () => {
    const w = wiredResources();
    w.repo.byId.mockResolvedValueOnce(aResource().build());
    await w.service.remove({ user: TEACHER, resourceId: RESOURCE });
    expect(w.storage.remove).not.toHaveBeenCalled();
    w.repo.byId.mockResolvedValueOnce(aResource().file().deleted().build());
    await w.service.remove({ user: TEACHER, resourceId: RESOURCE });
    expect(w.repo.remove).toHaveBeenCalledTimes(1);
  });

  it('keeps the delete when the object removal fails', async () => {
    const w = wiredResources();
    w.storage.remove.mockRejectedValueOnce(new Error('down'));
    const call = w.service.remove({ user: TEACHER, resourceId: RESOURCE });
    await expect(call).resolves.toBeUndefined();
    expect(w.repo.remove).toHaveBeenCalled();
  });

  it('removes nothing of another teacher’s lesson', async () => {
    const w = wiredResources();
    const call = w.service.remove({ user: OTHER_TEACHER, resourceId: RESOURCE });
    await expect(call).rejects.toBeInstanceOf(ForbiddenException);
    expect(w.repo.remove).not.toHaveBeenCalled();
    expect(w.storage.remove).not.toHaveBeenCalled();
  });
});
