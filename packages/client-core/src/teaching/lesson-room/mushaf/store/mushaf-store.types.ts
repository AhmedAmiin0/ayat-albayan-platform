import type { AyahKey, MarkKind, MushafMessage, WordKey } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';
import type { MushafSender, MushafState } from '../model';

export type MushafSink = (msg: MushafMessage) => void;

/**
 * One room's shared page for one viewer. An action applies locally first (only what this
 * viewer's role may do) and then goes out through `onSend`; a student's page turns stay local.
 */
export interface MushafStore {
  readonly me: MushafSender;
  readonly state: StoreApi<MushafState>;
  /** Leader: shares the page (the current one when `page` is left out). */
  open(page?: number): void;
  close(): void;
  /** Leader: turns everyone's page; anyone else: browses alone. */
  goto(page: number): void;
  next(): void;
  prev(): void;
  setFollow(on: boolean): void;
  setStudentPerm(on: boolean): void;
  /** Leader only; a word holds one kind, a new kind replaces the old. */
  mark(word: WordKey, kind: MarkKind): void;
  unmark(word: WordKey): void;
  /** The eraser on a word: its mark and its ayah's shading. */
  erase(word: WordKey): void;
  /** Leader, or a student while allowed. */
  shade(ayah: AyahKey, on: boolean): void;
  point(word: WordKey | null): void;
  /** Local only: this viewer's own page. */
  browse(page: number): void;
  /** Local only: back to the leader's page. */
  rejoinTeacher(): void;
  /** A message another participant sent (the sync engine calls it). */
  receive(msg: MushafMessage, from: MushafSender): void;
  /** What this viewer sends; returns the unsubscribe. */
  onSend(listener: MushafSink): () => void;
}
