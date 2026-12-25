import { formatPhone } from '@ab/core';
import type { DealCard } from '@ab/shared';
import type { DragEvent } from 'react';
import { t } from '@ab/web-kit';
import { formatAge } from '@/features/sales/leads';
import { dealTitle, fill, isolated } from '@/features/sales/pipeline/api';
import type { DealCardProps, DealCardView, DealContactLine } from './DealCard.types';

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
    title: dealTitle(card),
    contact: contactLine(card),
    channel: card.channel === null ? null : t.crm.inbox.channel[card.channel],
    age: formatAge(card.last_at, now),
    owner:
      owner === null
        ? null
        : { ...owner, label: fill(P.owner.spoken, { name: isolated(owner.name) }) },
    noOwner: ownersShown && card.owner === null,
    ownerLabel: P.owner.none,
    moveLabel: fill(P.card.moveSpoken, { name: isolated(dealTitle(card)) }),
  };
}

/** The deal's words, and its drag payload (the deal id) for the wide board. */
export function dealCardParts(props: DealCardProps) {
  const view = dealCardView(props);
  const onDragStart = (e: DragEvent<HTMLElement>) => {
    e.dataTransfer.setData('text/plain', props.card.deal_id);
    e.dataTransfer.effectAllowed = 'move';
  };
  const onMove = (opener: HTMLElement) => props.onMove(props.card, opener);
  const draggable = props.draggable && props.canMove && !props.pending;
  return { view, draggable, onDragStart, onMove };
}
