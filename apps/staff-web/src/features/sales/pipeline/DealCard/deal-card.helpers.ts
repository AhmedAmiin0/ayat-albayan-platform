import { formatPhone } from '@ab/core';
import type { DealCard } from '@ab/shared';
import { t } from '@ab/web-kit';
import { formatAge } from '@/features/sales/leads';
import { fill } from '@/features/sales/pipeline/api';
import type { DealCardView, DealContactLine } from './DealCard.types';

const P = t.crm.pipeline;

const hasName = (card: DealCard): boolean => card.name !== null && card.name.trim() !== '';

/** The contact's name, else its number (inbox.read only), else a word; no contact, its word. */
function contactLine(card: DealCard): DealContactLine {
  if (card.contact_id === null) return { kind: 'text', text: P.deals.noContactName };
  if (hasName(card)) return { kind: 'text', text: card.name ?? '' };
  return card.phone === null
    ? { kind: 'text', text: P.card.noName }
    : { kind: 'number', text: formatPhone(card.phone) };
}

interface ViewAsk {
  card: DealCard;
  now: Date;
  ownersShown: boolean;
}

/** The deal worded for the viewer; its owner is its contact's chat owner. */
export function dealCardView({ card, now, ownersShown }: ViewAsk): DealCardView {
  const owner = ownersShown && card.owner !== null ? card.owner : null;
  return {
    id: card.deal_id,
    contact: contactLine(card),
    channel: card.channel === null ? null : t.crm.inbox.channel[card.channel],
    age: formatAge(card.last_at, now),
    owner: owner === null ? null : { ...owner, label: fill(P.owner.spoken, { name: owner.name }) },
    noOwner: ownersShown && card.owner === null,
    ownerLabel: P.owner.none,
    moveLabel: fill(P.card.moveSpoken, { name: card.title }),
  };
}
