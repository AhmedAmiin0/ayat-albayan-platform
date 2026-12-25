import { vi } from 'vitest';
import {
  fakePolicy,
  type FakePolicyInput,
} from '@/modules/messaging/notification-rules/policy/policy.fakes';
import type { ReportPdfPublisher } from '@/modules/reporting/report-pdf/report-pdf.publisher';
import type { ReportPdfRepo } from '@/modules/reporting/report-pdf/report-pdf.repo';
import { ReportPaperTaker } from '@/modules/reporting/report-pdf/paper/report-paper.taker';
import type { ReportPaperRepo } from '@/modules/reporting/report-pdf/paper/report-paper.repo';
import type { PaperTurn } from '@/modules/reporting/report-pdf/paper/report-paper.types';
import type { ProcessOptions, Step, Through, World } from './report-paper.world.types';

// Test helper (not a test): one report row, its stored PDF and its messages, in memory.

export const PAYLOAD = {
  report_id: '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b',
  round: 1,
};

export const newWorld = (): World => ({
  row: { status: 'pending', round: 1, from: new Date(0), path: null, error: null },
  sent: new Set(),
  printed: [],
  stored: [],
  text: 'first',
  breaks: new Set(),
});

const cut = (w: World, at: Step): Promise<void> =>
  w.breaks.delete(at) ? Promise.reject(new Error(`cut at ${at}`)) : Promise.resolve();

function fakeRepo(w: World) {
  const isIn = (t: PaperTurn, ...from: string[]) =>
    w.row.round === t.round && from.includes(w.row.status);
  const waits = (t: PaperTurn) => isIn(t, 'pending', 'rendering');
  return {
    wanted: vi.fn((t: PaperTurn) => Promise.resolve(waits(t) ? { from: w.row.from } : null)),
    start: vi.fn((t: PaperTurn) => {
      const mine = waits(t);
      if (mine) Object.assign(w.row, { status: 'rendering', error: null });
      return Promise.resolve(mine);
    }),
    ready: vi.fn(async (t: PaperTurn, path: string) => {
      await cut(w, 'ready');
      if (waits(t)) Object.assign(w.row, { status: 'ready', path });
    }),
    failed: vi.fn((t: PaperTurn, error: string) => {
      const mine = waits(t) || isIn(t, 'failed');
      if (mine) Object.assign(w.row, { status: 'failed', error });
      return Promise.resolve(mine);
    }),
    givenUp: vi.fn((t: PaperTurn) => Promise.resolve(isIn(t, 'failed') ? w.row.error : null)),
    askMissing: vi.fn(() => Promise.resolve(0)),
  };
}

function fakePublisher(w: World) {
  const messages = [{ dedup_key: `report_ready:${PAYLOAD.report_id}` }];
  return {
    print: vi.fn(async () => {
      const text = w.text;
      w.printed.push(text);
      await cut(w, 'print');
      return { text };
    }),
    store: vi.fn(async (printed: { text: string }) => {
      w.stored.push(printed.text);
      await cut(w, 'store');
      return { path: 's1/l1.pdf', messages };
    }),
    close: vi.fn(() => Promise.resolve()),
  };
}

const same: Through = (part) => part;

/** One process over the world: its taker, and the parts it calls. */
export function paperProcess(w: World, { rules = {}, through = same }: ProcessOptions = {}) {
  const repo = through(fakeRepo(w));
  const publisher = through(fakePublisher(w));
  const queries = through({
    queueMessages: vi.fn(async (list: readonly { dedup_key: string }[]) => {
      for (const m of list) w.sent.add(m.dedup_key);
      await cut(w, 'tell');
    }),
  });
  const taker = new ReportPaperTaker(
    repo as unknown as ReportPaperRepo,
    publisher as unknown as ReportPdfPublisher,
    fakePolicy(rules),
    queries as unknown as ReportPdfRepo,
  );
  return { repo, publisher, queries, taker };
}

/** The teacher edits it. As in the trigger, one that waits already keeps its round. */
export function edit(w: World, text: string): void {
  w.text = text;
  const asksAgain = w.row.status !== 'pending';
  Object.assign(w.row, { status: 'pending', round: w.row.round + Number(asksAgain) });
}

export function paperWorld(rules: FakePolicyInput = {}) {
  const w = newWorld();
  return { w, ...paperProcess(w, { rules }), edit: (text: string) => edit(w, text) };
}
