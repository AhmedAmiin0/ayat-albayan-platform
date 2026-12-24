import type { DealBoard, DealCard } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';

// Tests only: the deal reads answered on a mock call(), as the page asks them.

export const DEAL_KEYS = ['pipeline.read', 'pipeline.move', 'contacts.read', 'inbox.read'] as const;

export function answerDealBoard(api: MockCall, board: DealBoard): void {
  api.answer('GET', '/crm/pipeline/custom', board);
}

export function answerDealPage(
  api: MockCall,
  page: { stage: string; items: DealCard[]; next?: string | null },
): void {
  api.answer('GET', '/crm/pipeline/custom/cards', {
    stage: page.stage,
    count: page.items.length,
    items: page.items,
    next_cursor: page.next ?? null,
    server_now: '2026-12-30T08:00:00.000Z',
  });
}
