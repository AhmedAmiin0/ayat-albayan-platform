import { aPipelineCard } from '@ab/shared/testing';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { LeadCard } from '@/features/sales/pipeline/LeadCard';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

it('a drag carries the lead; the move button names its card and itself', () => {
  const card = aPipelineCard().named('عميل').build();
  const onMove = vi.fn();
  const flags = { ownersShown: true, canMove: true, draggable: true, pending: false };
  const now = new Date('2026-12-30T10:00:00Z');
  render(<LeadCard card={card} base="admin" now={now} {...flags} onMove={onMove} />);
  const article = screen.getByRole('article', { name: 'عميل' });
  const event = createEvent.dragStart(article);
  const dataTransfer = { setData: vi.fn(), effectAllowed: 'none' };
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
  fireEvent(article, event);
  expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', card.lead_id);
  expect(dataTransfer.effectAllowed).toBe('move');
  const name = t.crm.pipeline.card.moveSpoken.replace('{name}', 'عميل');
  const button = screen.getByRole('button', { name });
  fireEvent.click(button);
  expect(onMove).toHaveBeenCalledWith(card, button);
});
