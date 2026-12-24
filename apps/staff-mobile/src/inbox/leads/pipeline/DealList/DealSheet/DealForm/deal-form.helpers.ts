import { pipelineNameSchema, type DealContact } from '@ab/shared';
import { t, type FilterPill } from '@ab/mobile-kit';
import { cardName } from '@/inbox/leads/pipeline/pipeline-words';
import type { DealFormErrors } from './DealForm.types';

const D = t.crm.pipeline.deals;

export const contactItems = (found: readonly DealContact[]): FilterPill<string>[] =>
  found.map((c) => ({ value: c.id, label: cardName(c) }));

/** A title that is empty once trimmed, else one past 60 characters. */
const titleError = (title: string): string | null => {
  if (pipelineNameSchema.safeParse(title).success) return null;
  return title.trim() === '' ? D.titleRequired : D.titleTooLong;
};

export const formErrors = (contact: string | null, title: string): DealFormErrors => ({
  contact: contact === null ? D.contactRequired : null,
  title: titleError(title),
});

export const hasErrors = (e: DealFormErrors): boolean => e.contact !== null || e.title !== null;

/** The stage the form opens on: the one on screen, else the pipeline's first. */
export const openingStage = (p: { stage: string | null; stages: readonly { id: string }[] }) =>
  p.stage ?? p.stages[0]?.id ?? '';
