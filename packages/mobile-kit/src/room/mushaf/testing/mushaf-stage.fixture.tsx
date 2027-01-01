// Test data only: the phone page stage on its own, over a store with no room (the leader's
// actions apply locally; others' messages arrive through `receive`).
import {
  createMushafStore,
  type MarksStudent,
  type MushafFilesPort,
  type MushafFontPort,
  type MushafSender,
  type SaveMarks,
} from '@ab/client-core/mushaf';
import { act, screen } from '@testing-library/react-native';
import { z } from 'zod';
import { freshQueryClient, renderWithQuery } from '../../../testing';
import type { RoomMushaf } from '../room/room-mushaf.types';
import { MushafStage } from '../stage/MushafStage';
import { fakeFiles, fakeFont } from './mushaf-pages.fixture';

export const LEAD: MushafSender = { identity: 'teacher-1', role: 'teacher' };
export const PUPIL: MushafSender = { identity: 'guest-1', role: 'guest' };
export const GUARDIAN: MushafSender = { identity: 'guardian-1', role: 'guardian' };

const ONE: readonly MarksStudent[] = [{ id: 's-1', name: 'سارة' }];

interface StageInput {
  me: MushafSender;
  files?: MushafFilesPort;
  onSaveMarks?: SaveMarks;
  students?: readonly MarksStudent[];
  font?: MushafFontPort;
}

const clients = new Set<ReturnType<typeof freshQueryClient>>();

/** The page queries keep a short gc timer: drop them so jest exits at once. */
export function clearStages(): void {
  clients.forEach((c) => c.clear());
  clients.clear();
}

export async function openStage(input: StageInput) {
  const mushaf = createMushafStore(input.me);
  const room: RoomMushaf = {
    mushaf,
    open: true,
    canShare: true,
    meeting: false,
    onSaveMarks: input.onSaveMarks ?? null,
    students: input.students ?? ONE,
    files: input.files ?? fakeFiles(),
    font: input.font ?? fakeFont(),
  };
  const sent: unknown[] = [];
  mushaf.onSend((msg) => void sent.push(msg));
  mushaf.receive({ t: 'open', on: true, p: 1 }, LEAD);
  const client = freshQueryClient();
  clients.add(client);
  const view = await renderWithQuery(<MushafStage room={room} />, client);
  const fromLead = async (msg: Parameters<typeof mushaf.receive>[0]) => {
    await act(async () => mushaf.receive(msg, LEAD));
  };
  return { mushaf, room, view, client, sent, fromLead };
}

/** A word of the drawn page by its key, once the page file is read. */
export const word = (key: string) => screen.findByTestId(`mushaf-word-${key}`);

const label = z.string().catch('');

export const labelOf = (el: { props: { accessibilityLabel?: unknown } }): string =>
  label.parse(el.props.accessibilityLabel);
