import { expect, test } from '@playwright/test';
import { withSql } from '../../support/core/schedule';
import { raceCourse } from '../../support/teaching/course-start-back';
import {
  backendPid, bookedCourse, dropPaused, emptyChange, grantedAdvisory, moveLater, pauseNow, resume,
  waitsOnAdvisory,
} from '../../support/teaching/course-lock';
import { failure, gate } from '../../support/teaching/teacher-clash';

// Migration 20261229000400: every write of a package's course takes course:<subscription> first,
// so a booking, a course change, a pause and a resume of one package wait on each other instead
// of locking rows in opposite orders (40P01). Two real sessions; committed rows are deleted.

const held = () => ({ taken: gate(), release: gate() });

test.describe('one lock order for a package course', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'database only: one run'));

  test('change_course waits for create_booking of its package, then sees its course', async () => {
    await withSql(async (a) => withSql(async (b) => withSql(async (watch) => {
      const c = await raceCourse(a);
      const pid = await backendPid(b);
      const h = held();
      try {
        const first = a.begin(async (tx) => {
          await bookedCourse(tx, c);
          h.taken.open();
          await h.release.wait;
        });
        await h.taken.wait;
        const second = b.begin((tx) => emptyChange(tx, c)).then(() => 'ok', failure);
        expect(await waitsOnAdvisory(watch, pid)).toBe(true);
        h.release.open();
        await first;
        expect(await second).toBe('P0001 course_changed');
      } finally {
        await dropPaused(a, c);
      }
    })));
  });

  test('a pause during a course change waits on the package lock and both land', async () => {
    await withSql(async (a) => withSql(async (b) => withSql(async (watch) => {
      const c = await raceCourse(a);
      const pid = await backendPid(b);
      const h = held();
      try {
        const rule = await bookedCourse(a, c);
        const first = a.begin(async (tx) => {
          await moveLater(tx, c, rule);
          h.taken.open();
          await h.release.wait;
        });
        await h.taken.wait;
        const second = pauseNow(b, c).then(() => 'ok', failure);
        expect(await waitsOnAdvisory(watch, pid)).toBe(true);
        h.release.open();
        await first;
        expect(await second).toBe('ok');
      } finally {
        await dropPaused(a, c);
      }
    })));
  });

  test('a resume waits on the package lock before any row lock', async () => {
    await withSql(async (a) => withSql(async (b) => withSql(async (watch) => {
      const c = await raceCourse(a);
      const pid = await backendPid(b);
      const h = held();
      try {
        await bookedCourse(a, c);
        const pause = await pauseNow(a, c);
        const first = a.begin(async (tx) => {
          await tx`select public.lock_courses(array[${c.sub}]::uuid[])`;
          h.taken.open();
          await h.release.wait;
        });
        await h.taken.wait;
        const second = resume(b, c, pause).then(() => 'ok', failure);
        expect(await waitsOnAdvisory(watch, pid)).toBe(true);
        h.release.open();
        await first;
        expect(await second).toBe('ok');
      } finally {
        await dropPaused(a, c);
      }
    })));
  });

  test('lock_courses takes its keys in uuid order', async () => {
    await withSql(async (a) => withSql(async (b) => withSql(async (watch) => {
      const [low, high] = ['00000000-0000-4000-8000-000000000001',
        'ffffffff-ffff-4fff-bfff-fffffffffffe'];
      const pid = await backendPid(b);
      const h = held();
      const first = a.begin(async (tx) => {
        await tx`select public.lock_courses(array[${high}]::uuid[])`;
        h.taken.open();
        await h.release.wait;
      });
      await h.taken.wait;
      const second = b.begin((tx) => tx`select public.lock_courses(
        array[${high}, ${low}]::uuid[])`).then(() => 'ok', failure);
      expect(await waitsOnAdvisory(watch, pid)).toBe(true);
      expect(await grantedAdvisory(watch, pid)).toBe(1);
      h.release.open();
      await first;
      expect(await second).toBe('ok');
    })));
  });
});
