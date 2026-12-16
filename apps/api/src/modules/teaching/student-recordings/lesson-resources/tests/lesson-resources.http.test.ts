import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSON, OTHER_STUDENT, RESOURCE, STUDENT } from './lesson-resource.builder';
import { resourcesApp } from './resources-app.test-util';

type App = Awaited<ReturnType<typeof resourcesApp>>;
const MINE = `/teachers/me/lessons/${LESSON}/resources`;
const UNKNOWN = '99999999-9999-4999-8999-999999999999';
const LINK = { kind: 'link', title: 'سورة الملك', url: 'https://quran.com/67' };
const PDF = { kind: 'file', mime: 'application/pdf', size: 900 };

// Every teacher and family route of a lesson's resources, as the right login and as the wrong one:
// another teacher 403, another family 404, an unknown lesson 404; nothing read, signed or written.
describe('lesson resources over HTTP', () => {
  let t: App;
  beforeAll(async () => {
    t = await resourcesApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('the teacher lists, signs an upload, adds a link and deletes', async () => {
    expect((await t.call({ method: 'GET', url: MINE, who: 'teacher' })).statusCode).toBe(200);
    const slot = await t.call({
      method: 'POST',
      url: `${MINE}/upload-url`,
      who: 'teacher',
      body: PDF,
    });
    expect([slot.statusCode, slot.json().bucket]).toEqual([200, 'lesson-resources']);
    const link = await t.call({ method: 'POST', url: MINE, who: 'teacher', body: LINK });
    expect([link.statusCode, link.json().url]).toEqual([201, LINK.url]);
    const del = await t.call({
      method: 'DELETE',
      url: `/teachers/me/lesson-resources/${RESOURCE}`,
      who: 'teacher',
    });
    expect(del.statusCode).toBe(204);
  });

  it('refuses a body outside the limits with 400', async () => {
    const bad = [
      { ...PDF, mime: 'video/mp4' },
      { ...PDF, size: 21 * 1024 * 1024 },
    ];
    for (const body of bad) {
      expect(
        (await t.call({ method: 'POST', url: `${MINE}/upload-url`, who: 'teacher', body }))
          .statusCode,
      ).toBe(400);
    }
    const http = { ...LINK, url: 'http://quran.com/67' };
    expect(
      (await t.call({ method: 'POST', url: MINE, who: 'teacher', body: http })).statusCode,
    ).toBe(400);
    expect(t.storage.signedUpload).not.toHaveBeenCalled();
    expect(t.repo.insert).not.toHaveBeenCalled();
  });

  it('answers another teacher 403 on every teacher route, and touches nothing', async () => {
    const calls = [
      { method: 'GET' as const, url: MINE },
      { method: 'POST' as const, url: `${MINE}/upload-url`, body: PDF },
      { method: 'POST' as const, url: MINE, body: LINK },
      { method: 'DELETE' as const, url: `/teachers/me/lesson-resources/${RESOURCE}` },
    ];
    for (const c of calls)
      expect((await t.call({ ...c, who: 'otherTeacher' })).statusCode).toBe(403);
    for (const fn of [t.repo.ofLesson, t.repo.insert, t.repo.remove, t.storage.signedUpload]) {
      expect(fn).not.toHaveBeenCalled();
    }
  });

  it('answers 404 for an unknown lesson', async () => {
    const url = `/teachers/me/lessons/${UNKNOWN}/resources`;
    expect((await t.call({ method: 'GET', url, who: 'teacher' })).statusCode).toBe(404);
  });

  it('the guardian reads the lesson their student attends; another family gets 404', async () => {
    const mine = `/portal/students/${STUDENT}/lessons/${LESSON}/resources`;
    const ok = await t.call({ method: 'GET', url: mine, who: 'guardian' });
    expect([ok.statusCode, ok.json().items.length]).toEqual([200, 2]);
    expect((await t.call({ method: 'GET', url: mine, who: 'otherGuardian' })).statusCode).toBe(404);
    const theirs = `/portal/students/${OTHER_STUDENT}/lessons/${LESSON}/resources`;
    expect((await t.call({ method: 'GET', url: theirs, who: 'otherGuardian' })).statusCode).toBe(
      404,
    );
  });

  it('keeps the family off the teacher routes and the teacher off the staff route', async () => {
    expect(
      (await t.call({ method: 'POST', url: MINE, who: 'guardian', body: LINK })).statusCode,
    ).toBe(403);
    const staff = `/lessons/${LESSON}/resources`;
    expect((await t.call({ method: 'GET', url: staff, who: 'teacher' })).statusCode).toBe(403);
    expect((await t.call({ method: 'GET', url: staff, who: 'admin' })).statusCode).toBe(200);
  });
});
