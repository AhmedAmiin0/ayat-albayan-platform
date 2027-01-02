import { counted } from '@ab/core';
import type { Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import { gotoLoaded } from '../../support/core/page-loaded';
import {
  addLeave,
  dropLeaveScene,
  type LeaveScene,
  openLessonOf,
  seedLeaveScene,
  setLeavePart,
} from '../../support/teaching/leave-lessons';

// Days off with booked lessons in them, and a decision for each one (R-HR-02, docs/83-hr.md §5).

const S = ar.hr.standIn;
const W = S.web;
const A = ar.availability;
/** The e2e teacher, by the name global setup gives her. */
const TEACHER = 'أبرار';

let scene: LeaveScene;
test.beforeEach(async () => {
  scene = await seedLeaveScene();
});
test.afterEach(() => dropLeaveScene(scene));

/** The four choices of one lesson; a group on every width, unlike the table row. */
const choicesOf = (page: Page, student: string) =>
  page.getByRole('group', { name: new RegExp(student) });

async function openDaysForm(page: Page) {
  await gotoLoaded(page, `/admin/teachers/${scene.teacherId}?tab=timeoff`);
  await page.getByRole('button', { name: A.timeOffAdd }).click();
  const form = page.getByRole('dialog', { name: A.timeOffAdd });
  await form.getByLabel(A.startsAt, { exact: true }).fill(scene.sunday);
  await form.getByLabel(A.endsAt, { exact: true }).fill(scene.sunday);
  return form;
}

test('days off are saved, then each of their lessons gets its answer', async ({ asRole }) => {
  test.setTimeout(90_000);
  await setLeavePart(true);
  const page = await asRole('admin');

  // The form counts first; the save closes the days and moves nothing.
  const form = await openDaysForm(page);
  const inTheDays = form.getByRole('region', { name: W.touched.title });
  await expect(inTheDays).toContainText(counted(W.touched.booked, 2));
  await form.getByRole('button', { name: A.timeOffAdd }).click();
  const saved = page.getByRole('dialog', { name: W.saved.title });
  await expect(saved).toContainText(W.saved.body);
  expect(await openLessonOf(scene.covered)).toMatchObject([{ teacher_id: scene.teacherId }]);
  await saved.getByRole('link', { name: W.saved.open }).click();

  // One lesson to the stand-in chosen from the list, the other one stays as it is.
  const { covered, kept, standIn } = scene;
  const title = W.leaveOf.replace('{name}', TEACHER);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  const choices = choicesOf(page, covered.student);
  const proposal = choices.getByRole('button', { name: S.choices.stand_in });
  // Only proposed: no choice is pressed until somebody presses it.
  await expect(proposal).toHaveAttribute('aria-pressed', 'false');
  const change = new RegExp(`^${W.changeTeacher}.*${covered.student}`);
  await page.getByRole('button', { name: change }).click();
  const picker = page.getByRole('dialog', {
    name: W.picker.title.replace('{student}', covered.student),
  });
  await picker.getByRole('button', { name: `${W.picker.use} ${standIn.name}` }).click();
  await expect(proposal).toHaveAttribute('aria-pressed', 'true');
  await choicesOf(page, kept.student).getByRole('button', { name: S.choices.keep }).click();
  await expect(page.getByText(S.told.keep)).toBeVisible();
  expect(await openLessonOf(covered)).toMatchObject([{ teacher_id: scene.teacherId }]);

  await page.getByRole('button', { name: W.save }).click();
  await expect(page.getByText(counted(W.savedCount, 2))).toBeVisible();
  await expect(page.getByText(W.allDecided)).toBeVisible();
  expect(await openLessonOf(covered)).toEqual([
    { teacher_id: standIn.id, starts_at: covered.startsAt },
  ]);
  expect(await openLessonOf(kept)).toEqual([
    { teacher_id: scene.teacherId, starts_at: kept.startsAt },
  ]);
});

test('the teachers page leads to the leave, and the schedule says who is away', async ({
  asRole,
}) => {
  await setLeavePart(true);
  const id = await addLeave(scene);
  const page = await asRole('admin');
  await gotoLoaded(page, '/admin/teachers');
  await page.getByRole('link', { name: W.openList }).click();
  const leave = new RegExp(`${TEACHER}.*${counted(W.toDecideCount, 2)}`);
  await page.getByRole('link', { name: leave }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/leave-lessons/${id}$`));
  await expect(choicesOf(page, scene.kept.student)).toBeVisible();

  await gotoLoaded(page, `/admin/schedule?view=day&day=${scene.sunday}`);
  const day = page.getByRole('region', { name: TEACHER, exact: true });
  await expect(day).toContainText(W.inLeave);
});

test('with the part off there is no line, no count and no page', async ({ asRole }) => {
  await setLeavePart(false);
  const id = await addLeave(scene);
  const page = await asRole('admin');
  await gotoLoaded(page, '/admin/teachers');
  await expect(page.getByRole('link', { name: W.openList })).toHaveCount(0);
  for (const path of ['/admin/leave-lessons', `/admin/leave-lessons/${id}`]) {
    await gotoLoaded(page, path);
    await expect(page.getByText(ar.common.notFound)).toBeVisible();
  }
  const form = await openDaysForm(page);
  await expect(form.getByText(A.timeOffTzHint)).toBeVisible();
  await expect(form.getByRole('region', { name: W.touched.title })).toHaveCount(0);
});
