import type { DealCard } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { leadAge } from '@/inbox/shared/format';
import { cardName } from './pipeline-words';

const D = t.crm.pipeline.deals;

/** A title isolated by its first letter, so a Latin or numbered title keeps its own order. */
const isolated = (text: string): string => `\u2068${text}\u2069`;

/** The deal's contact: its name, else the number for a viewer with it; a deal with no contact. */
export const dealContactName = (card: Pick<DealCard, 'contact_id' | 'name' | 'phone'>): string =>
  card.contact_id === null ? D.noContactName : cardName(card);

/** The channel (none without a contact) and the age of the last message, from server_now. */
export function dealMeta(card: DealCard, now: Date): string {
  const age = leadAge(card.last_at, now);
  return card.channel === null ? age : `${t.crm.inbox.channel[card.channel]} · ${age}`;
}

/** A deal's title, or its word when the title holds a number the viewer may not see. */
export const dealTitle = (deal: { title: string | null }): string => deal.title ?? D.hiddenTitle;

export const dealMoveTitle = (title: string): string =>
  D.moveTitle.replace('{title}', isolated(title));

export const dealMovedText = (title: string, stage: string): string =>
  D.moved.replace('{title}', isolated(title)).replace('{stage}', isolated(stage));

export const dealSavedText = (title: string): string => D.saved.replace('{title}', isolated(title));

export const dealStageChangedText = (stage: string): string =>
  D.stageChanged.replace('{stage}', isolated(stage));
