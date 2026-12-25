import { aDealCard } from '@ab/shared/testing';
import type { DealCard as DealCardData } from '@ab/shared';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { DealCard } from '@/features/sales/pipeline/DealCard';

const P = t.crm.pipeline;
const NOW = new Date('2026-12-30T08:00:00.000Z');
const OWNER = { id: 'a2000000-0000-4000-8000-000000000002', name: 'سلمى' };

function show(card: DealCardData, patch: { ownersShown?: boolean; canMove?: boolean } = {}) {
  const onMove = vi.fn();
  render(
    <DealCard
      card={card}
      now={NOW}
      ownersShown={patch.ownersShown ?? true}
      canMove={patch.canMove ?? true}
      draggable
      pending={false}
      onMove={onMove}
    />,
  );
  const name = card.title ?? P.deals.hiddenTitle;
  return { article: screen.getByRole('article', { name }), onMove };
}

/** A name inside a sentence is isolated (U+2068 … U+2069). */
const iso = (name: string) => `\u2068${name}\u2069`;
describe('the deal card', () => {
  it('the title, the owner spoken, the contact, the channel chip and the age from server_now', () => {
    const { article } = show(aDealCard().titled('باقة شهرية').ownedBy(OWNER).build());
    expect(within(article).getByText('باقة شهرية')).toBeTruthy();
    expect(
      within(article).getByRole('img', { name: P.owner.spoken.replace('{name}', iso('سلمى')) }),
    ).toBeTruthy();
    expect(within(article).getByText('عميل تجريبي')).toBeTruthy();
    expect(within(article).getByText(t.crm.inbox.channel.whatsapp).className).toContain(
      'bg-lapis-wash',
    );
    expect(article.textContent).toMatch(/55|ساعة|دقيقة/);
    expect(within(article).queryByText(P.owner.none)).toBeNull();
  });

  it('nobody owns the chat: the «؟» circle spoken «بلا مسؤول» and the line under it', () => {
    const { article } = show(aDealCard().ownedBy(null).build());
    expect(within(article).getByRole('img', { name: P.owner.none })).toBeTruthy();
    expect(within(article).getByText(P.owner.none)).toBeTruthy();
  });

  it('owners hidden: no initial and no «بلا مسؤول»', () => {
    const { article } = show(aDealCard().build(), { ownersShown: false });
    expect(within(article).queryByRole('img')).toBeNull();
    expect(within(article).queryByText(P.owner.none)).toBeNull();
  });

  it('no name: the number left to right; no number: «عميل بلا اسم»', () => {
    const { article } = show(aDealCard().named(null).withPhone('+966500006501').build());
    const number = within(article).getByText('+966 50 000 6501');
    expect(number.closest('[dir="ltr"]')).toBeTruthy();
  });

  it('a hidden number and no name read «عميل بلا اسم»', () => {
    const { article } = show(aDealCard().named(null).withPhone(null).build());
    expect(within(article).getByText(P.card.noName)).toBeTruthy();
  });

  it('a deal with no contact says so and shows no channel', () => {
    const { article } = show(aDealCard().noContact().build());
    expect(within(article).getByText(P.deals.noContactName)).toBeTruthy();
    expect(within(article).queryByText(t.crm.inbox.channel.whatsapp)).toBeNull();
  });

  it('a 60-character title and name wrap inside the card', () => {
    const long = 'ص'.repeat(60);
    const { article } = show(aDealCard().titled(long).named('ن'.repeat(60)).build());
    expect(within(article).getByText(long).className).toContain('wrap-anywhere');
    expect(within(article).getByText('ن'.repeat(60)).className).toContain('wrap-anywhere');
  });

  it('«نقل إلى…» is secondary, spoken with the title, and opens the dialog', () => {
    const card = aDealCard().titled('باقة').build();
    const { article, onMove } = show(card);
    const button = within(article).getByRole('button', {
      name: P.card.moveSpoken.replace('{name}', iso('باقة')),
    });
    expect(button.textContent).toBe(P.card.move);
    fireEvent.click(button);
    expect(onMove).toHaveBeenCalledWith(card, button);
  });

  it('a title hidden for its number reads as a hidden title, on the card and its button', () => {
    const { article } = show(aDealCard().titled(null).build());
    expect(within(article).getByText(P.deals.hiddenTitle)).toBeTruthy();
    const name = P.card.moveSpoken.replace('{name}', iso(P.deals.hiddenTitle));
    expect(within(article).getByRole('button', { name })).toBeTruthy();
  });

  it('without pipeline.move: no button, no drag', () => {
    const { article } = show(aDealCard().build(), { canMove: false });
    expect(within(article).queryByRole('button')).toBeNull();
  });
});
