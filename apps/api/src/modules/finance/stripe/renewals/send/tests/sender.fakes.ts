import type { TablesInsert } from '@ab/db';
import { vi } from 'vitest';
import type { AuditEntry, AuditService } from '@/common/audit/audit.service';
import type { TemplatesRepo } from '@/modules/messaging/whatsapp';
import type { LinkRow, PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import {
  RenewalLinks,
  type RenewalMessagesRepo,
  RenewalSender,
  RenewalTexts,
} from '@/modules/finance/stripe/renewals/send';
import type { RenewalsRepo } from '@/modules/finance/stripe/renewals/store';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

export const MAKER = 'maker-profile';
export const DAY_END = '2027-01-02T18:00:00.000Z';
type Message = TablesInsert<'messages'>;
interface Move {
  id: string;
  from: string;
  to: string;
  linkId?: string;
}

/** payment_links in memory, its request id unique as in the database. */
function linksTable(log: string[]) {
  const table: LinkRow[] = [];
  const find = (by: (link: LinkRow) => boolean) => table.find(by) ?? null;
  return {
    table,
    byRequest: vi.fn(async (id: string) => find((l) => l.client_request_id === id)),
    get: vi.fn(async (id: string) => find((l) => l.id === id)),
    insert: vi.fn(async (row: TablesInsert<'payment_links'>) => {
      if (find((l) => l.client_request_id === row.client_request_id))
        throw new Error('payment_links insert failed: duplicate key value');
      const made = { ...linkRow(), ...row } as LinkRow;
      table.push(made);
      log.push('link');
      return made;
    }),
  };
}

/** The sender with the real links and texts over tables in memory; writes stand in `log`. */
export function senderWorld() {
  const log: string[] = [];
  const links = linksTable(log);
  const messages: Message[] = [];
  const queue = vi.fn(async (message: Message) => {
    if (messages.some((m) => m.dedup_key === message.dedup_key)) return 0;
    messages.push(message);
    log.push('message');
    return 1;
  });
  const moves: Move[] = [];
  const rows = {
    maker: vi.fn(async (): Promise<string | null> => MAKER),
    renewLink: vi.fn(async () => true),
    move: vi.fn(async (move: Move) => {
      moves.push(move);
      log.push('move');
      return true;
    }),
  };
  const entries: AuditEntry[] = [];
  const audit = { record: async (entry: AuditEntry) => void entries.push(entry) };
  const store = rows as unknown as RenewalsRepo;
  const sender = new RenewalSender(
    new RenewalLinks(links as unknown as PaymentLinksRepo, store, audit as AuditService),
    new RenewalTexts({ cached: async () => null } as unknown as TemplatesRepo),
    { queue } as unknown as RenewalMessagesRepo,
    store,
  );
  return { sender, log, links, messages, queue, moves, rows, entries };
}
