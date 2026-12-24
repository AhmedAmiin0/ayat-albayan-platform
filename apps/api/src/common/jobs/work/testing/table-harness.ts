import { TableDelivery } from '@/common/jobs/work/table';
import type { WorkHarness } from './work-delivery.contract.types';
import { PROBE_KIND, PROBE_LIMIT_MS } from './probe.work';
import { FakeWorkStore } from './work-store.fake';

// Test helper (not a test): table deliveries («processes») over one fake table and one clock.

const HARNESS_NOW = Date.parse('2026-12-24T12:00:00Z');

export interface TableHarness extends WorkHarness {
  store: FakeWorkStore;
  nowMs(): number;
}

export function tableHarness(): TableHarness {
  const clock = { ms: HARNESS_NOW };
  const store = new FakeWorkStore(() => clock.ms);
  const now = () => new Date(clock.ms);
  return {
    store,
    nowMs: () => clock.ms,
    process: () => new TableDelivery({ store, now, random: () => 0.5 }),
    async ask({ kind = PROBE_KIND, payload = { n: 1 }, ...over }) {
      const name = `${kind}:${JSON.stringify(payload)}`;
      await store.add([{ kind, payload, subject: name, key: name, ...over }]);
      return store.rows.length;
    },
    async dieWithOne() {
      const kinds = [PROBE_KIND];
      await store.claim({ lane: 'paper', kinds, atOnce: 1, take: 1, holdMs: PROBE_LIMIT_MS });
    },
    passTime: (ms) => (clock.ms += ms),
    row(id) {
      const row = store.rows.find((r) => r.id === id);
      if (!row) throw new Error(`no item ${String(id)}`);
      return row;
    },
  };
}
