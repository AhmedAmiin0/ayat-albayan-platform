import { aDealCard } from '@ab/shared/testing';
import type { DragEvent } from 'react';
import { expect, it, vi } from 'vitest';
import { dealCardParts } from '@/features/sales/pipeline/DealCard/deal-card.helpers';

const now = new Date('2026-12-30T10:00:00Z');
const props = {
  ...{ card: aDealCard().build(), now, ownersShown: true, canMove: true },
  ...{ draggable: true, pending: false, onMove: vi.fn() },
};

it('a drag carries the deal; moving names the deal and its button', () => {
  const parts = dealCardParts(props);
  const dataTransfer = { setData: vi.fn(), effectAllowed: 'none' };
  parts.onDragStart({ dataTransfer } as unknown as DragEvent<HTMLElement>);
  expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', props.card.deal_id);
  expect(dataTransfer.effectAllowed).toBe('move');
  const opener = document.createElement('button');
  parts.onMove(opener);
  expect(props.onMove).toHaveBeenCalledWith(props.card, opener);
});

it('cannot be dragged while it waits, nor by who may not move', () => {
  expect(dealCardParts(props).draggable).toBe(true);
  expect(dealCardParts({ ...props, pending: true }).draggable).toBe(false);
  expect(dealCardParts({ ...props, canMove: false }).draggable).toBe(false);
});
