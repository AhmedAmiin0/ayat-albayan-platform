import { createMushafStore, type MushafFilesPort, type MushafSender } from '@ab/client-core/mushaf';
import { act, screen, waitFor } from '@testing-library/react';
import { expect } from 'vitest';
import type {
  MarksStudent,
  RoomMushaf,
  SaveMarks,
} from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';
import { MushafStage } from '@ab/web-kit/classroom/room/mushaf/stage/MushafStage';
import { renderWithClient } from '@ab/web-kit/testing/query-render';
import { fakeFiles, fakeFont } from './mushaf-pages.fixture';

// Test data only: the page stage on its own, over a store with no room (the leader's actions
// apply locally; others' messages arrive through `receive`).

export const LEAD: MushafSender = { identity: 'teacher-1', role: 'teacher' };
export const PUPIL: MushafSender = { identity: 'student-1', role: 'guest' };
export const GUARDIAN: MushafSender = { identity: 'guardian-1', role: null };

const ONE: readonly MarksStudent[] = [{ id: 's-1', name: 'سارة' }];

export interface StageInput {
  me: MushafSender;
  files?: MushafFilesPort;
  onSaveMarks?: SaveMarks;
  /** The lesson's students (one by default). */
  students?: readonly MarksStudent[];
}

export function openStage({ me, files = fakeFiles(), onSaveMarks, students = ONE }: StageInput) {
  const mushaf = createMushafStore(me);
  const room: RoomMushaf = {
    mushaf,
    open: true,
    canShare: true,
    meeting: false,
    onSaveMarks: onSaveMarks ?? null,
    students,
    files,
    font: fakeFont(),
  };
  act(() => mushaf.receive({ t: 'open', on: true, p: 1 }, LEAD));
  const view = renderWithClient(<MushafStage room={room} />);
  const fromLead = (msg: Parameters<typeof mushaf.receive>[0]) =>
    act(() => mushaf.receive(msg, LEAD));
  return { mushaf, room, view, fromLead };
}

export const stage = () => screen.getByTestId('mushaf-stage');

/** The page is drawn (text read, font settled). */
export async function drawn(): Promise<void> {
  await waitFor(() => expect(stage().dataset.ready).toBe('true'));
}

export const word = (key: string): HTMLElement => {
  const found = screen.getAllByTestId('mushaf-word').find((w) => w.dataset.key === key);
  if (!found) throw new Error(`no word ${key}`);
  return found;
};
