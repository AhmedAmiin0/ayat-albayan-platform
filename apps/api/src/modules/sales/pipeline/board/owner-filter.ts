import { pipelineOwnerSchema, type PipelineOwner } from '@ab/shared';
import { z } from 'zod';
import type { OwnerMode, PipelineViewer } from './board.types';

const baseSchema = z.enum(['admin', 'sales']);
const wordSchema = z.enum(['all', 'mine', 'none']);
const modeSchema = z.enum(['all', 'mine', 'none', 'person']);

/** The owner filter a role opens on: «عملائي» for sales, «الكل» for the admin (web and phone). */
const DEFAULT_OWNER = z
  .record(baseSchema, pipelineOwnerSchema)
  .readonly()
  .decode({ admin: 'all', sales: 'mine' });

const WORD_MODES = z
  .record(wordSchema, modeSchema)
  .readonly()
  .decode({ all: 'all', mine: 'mine', none: 'none' });

const modeOf = (owner: PipelineOwner): OwnerMode => {
  const word = wordSchema.safeParse(owner);
  return word.success ? WORD_MODES[word.data] : 'person';
};

interface OwnerAsk {
  applied: PipelineOwner;
  mode: OwnerMode;
  owner: string | null;
}

/**
 * The filter applied: the asked one, else the role's default. While nobody can assign (inbox and
 * contacts both off) there is no filter and everyone sees all.
 */
export function ownerAsk(
  asked: PipelineOwner | undefined,
  viewer: PipelineViewer,
  shown: boolean,
): OwnerAsk {
  const applied = shown ? (asked ?? DEFAULT_OWNER[viewer.base]) : 'all';
  const mode = modeOf(applied);
  return { applied, mode, owner: mode === 'person' ? applied : null };
}
