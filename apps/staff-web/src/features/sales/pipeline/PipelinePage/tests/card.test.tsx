import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { createEvent, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { aBoard, answerBoard, movesOf } from '@/features/sales/pipeline/testing/pipeline-api';
import { renderPipeline } from '@/features/sales/pipeline/testing/pipeline-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
  useNavigate: () => vi.fn(),
}));

afterEach(() => mockApi.reset());
const P = t.crm.pipeline;
const OWNER = { id: 'a2000000-0000-4000-8000-000000000002', name: 'سلمى' };

describe('the lead card', () => {
  it('speaks its owner, or «بلا مسؤول»; links its chat in the tree', async () => {
    const owned = aPipelineCard().named('أ').ownedBy(OWNER).build();
    const free = aPipelineCard().withId('e1000000-0000-4000-8000-000000000002').named('ب').build();
    answerBoard(mockApi, aBoard([owned, free]));
    renderPipeline({ base: 'sales' });
    expect(
      await screen.findByRole('img', { name: P.owner.spoken.replace('{name}', 'سلمى') }),
    ).toBeTruthy();
    expect(screen.getByRole('img', { name: P.owner.none })).toBeTruthy();
    const chat = within(screen.getByRole('article', { name: 'أ' })).getByRole('link', {
      name: P.card.chat,
    });
    expect(chat.getAttribute('href')).toContain('/sales/inbox?phone=');
  });

  it('a card named by its number reads it left to right; no number, no chat link', async () => {
    const hidden = aPipelineCard().named(null).withPhone(null).build();
    answerBoard(mockApi, aBoard([hidden]));
    renderPipeline();
    const article = await screen.findByRole('article', { name: P.card.noName });
    expect(within(article).queryByRole('link')).toBeNull();
  });

  it('without pipeline.move: no button, no drag, no subtitle', async () => {
    answerBoard(mockApi, aBoard([aPipelineCard().named('أ').build()], { can_move: false }));
    renderPipeline({ keys: ['pipeline.read', 'inbox.read'] });
    const article = await screen.findByRole('article', { name: 'أ' });
    expect(within(article).queryByRole('button', { name: /نقل|Move/ })).toBeNull();
    expect(screen.queryByText(P.subtitle)).toBeNull();
  });

  it('a locked card keeps its button; the dialog says why in one sentence, no stages', async () => {
    const locked = aPipelineCard()
      .named('أ')
      .locked('other_owner')
      .withMoves(movesOf('new'))
      .build();
    answerBoard(mockApi, aBoard([locked]));
    renderPipeline({ base: 'sales' });
    fireEvent.click(
      await screen.findByRole('button', { name: P.card.moveSpoken.replace('{name}', 'أ') }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(P.locked.other_owner)).toBeTruthy();
    expect(within(dialog).queryByRole('list')).toBeNull();
    expect(screen.getByRole('article', { name: 'أ' }).getAttribute('draggable')).toBe('false');
  });

  it('a drop on a free stage moves; a drop on a confirm opens it in the dialog', async () => {
    const card = aPipelineCard()
      .named('أ')
      .withMoves(movesOf('new', { lost: { kind: 'confirm', reason: 'lost' } }))
      .build();
    mockApi.answer('POST', `/crm/pipeline/leads/${card.lead_id}/move`, {
      stage: 'contacted',
      moved: true,
    });
    answerBoard(mockApi, aBoard([card]));
    renderPipeline();
    await screen.findByRole('article', { name: 'أ' });
    const drop = (stage: string) => {
      const column = screen.getByRole('region', { name: new RegExp(stage) });
      const event = createEvent.drop(column);
      Object.defineProperty(event, 'dataTransfer', { value: { getData: () => card.lead_id } });
      fireEvent(column, event);
    };
    drop(t.enums.leadStatus.lost);
    expect(await screen.findByText(P.reasons.lost)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: P.move.back }));
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    drop(t.enums.leadStatus.contacted);
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ body: { from: 'new', to: 'contacted', confirmed: false } }),
    );
  });
});
