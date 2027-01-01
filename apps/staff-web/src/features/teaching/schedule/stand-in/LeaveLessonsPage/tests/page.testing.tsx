import type { CoverRow, LeaveChoice } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react';
import { t } from '@ab/web-kit';
import { LeaveLessonsPage } from '@/features/teaching/schedule/stand-in';
import {
  cover,
  LEAVE,
  leaveList,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { renderLeave, type LeaveRender } from '@/test/leave-harness';

// Tests only: the page of one leave, and the few things a person does on it.

export const LEAVES = '/lessons/in-leave';
export const LIST = `/lessons/in-leave/${LEAVE}`;

export const answerLeave = (mockApi: MockCall, rows: CoverRow[]) => {
  mockApi.answer('GET', LEAVES, leaveList(rows.length));
  mockApi.answer('GET', LIST, cover(...rows));
};

export const renderPage = (options?: LeaveRender) =>
  renderLeave(<LeaveLessonsPage timeOffId={LEAVE} />, options);

export function openLeave(mockApi: MockCall, rows: CoverRow[], options?: LeaveRender) {
  answerLeave(mockApi, rows);
  return renderPage(options);
}

export const rowOf = (row: CoverRow) =>
  screen.findByRole('row', { name: new RegExp(row.students[0]?.name ?? '') });

/** `name` may be a part of the accessible name. */
export const buttonIn = (row: HTMLElement, name: string) =>
  within(row).getByRole('button', { name: new RegExp(name) });

export const choose = async (row: CoverRow, choice: LeaveChoice) => {
  const line = await rowOf(row);
  fireEvent.click(within(line).getByRole('button', { name: t.hr.standIn.choices[choice] }));
  return line;
};

export const pressedIn = (row: HTMLElement) =>
  within(within(row).getByRole('group'))
    .getAllByRole('button', { pressed: true })
    .map((b) => b.textContent);

/** Presses the stand-in choice on each: the proposals of these rows are accepted by hand. */
export const accept = async (...rows: CoverRow[]) => {
  for (const row of rows) await choose(row, 'stand_in');
};

export const acceptAllButton = () =>
  screen.queryByRole('button', { name: new RegExp(t.hr.standIn.web.acceptAll.one.slice(0, 16)) });

export const saveButton = () => screen.getByRole('button', { name: t.hr.standIn.web.save });
