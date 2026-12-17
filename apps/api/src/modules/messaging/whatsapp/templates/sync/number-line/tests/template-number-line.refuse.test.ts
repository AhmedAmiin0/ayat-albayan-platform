import type { TemplateLineSync } from '@ab/shared';
import type { WaLine } from '@ab/catalog';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NumberRef } from '@/modules/messaging/whatsapp/templates/catalog/types';
import {
  syncByLine, type NumberLineDeps,
} from '@/modules/messaging/whatsapp/templates/sync/number-line/template-number-line';

// Under legacy only the number the line really sends from may run that line's sync.

const NOW = new Date('2026-12-16T09:00:00Z');
const ref = (over: Partial<NumberRef> = {}): NumberRef => ({
  id: 'n1',
  purpose: 'notifications',
  is_default: true,
  waba_id: null,
  provider: 'meta',
  enabled: true,
  ...over,
});
const synced = (line: WaLine): TemplateLineSync => ({
  line,
  provider: 'meta',
  configured: true,
  waba_id: null,
  phone_number_id: null,
  ok: true,
  checked_at: NOW.toISOString(),
  meta_count: 2,
  synced: 2,
  imported: [],
  skipped: [],
});
const numberRef = vi.fn(async (): Promise<NumberRef | null> => ref());
const syncLine = vi.fn(async (line: WaLine) => synced(line));
const deps: NumberLineDeps = { queries: { numberRef }, syncLine, activeNumberId: () => undefined };

describe('syncByLine refuses a number that is not its line’s', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('WA_PROVIDER', 'meta');
    vi.stubEnv('WA_CHAT_PROVIDER', 'meta');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['not_configured', ref({ enabled: false })],
    ['evolution_no_templates', ref({ provider: 'evolution' })],
    ['not_line_number', ref({ provider: 'crm' })],
    ['not_line_number', ref({ purpose: 'chat', provider: 'kapso' })],
  ])('answers %s without a sync', async (error, row) => {
    numberRef.mockResolvedValueOnce(row);
    expect(await syncByLine(deps, 'n1', NOW)).toMatchObject({
      ok: false,
      error,
      number_ids: [],
    });
    expect(syncLine).not.toHaveBeenCalled();
  });

  it('a disabled evolution number answers not_configured first', async () => {
    numberRef.mockResolvedValueOnce(ref({ enabled: false, provider: 'evolution' }));
    expect(await syncByLine(deps, 'n1', NOW)).toMatchObject({ error: 'not_configured' });
  });

  it('the enabled crm notifications number keeps syncing its line', async () => {
    vi.stubEnv('WA_PROVIDER', 'crm');
    numberRef.mockResolvedValueOnce(ref({ provider: 'crm' }));
    expect(await syncByLine(deps, 'n1', NOW)).toMatchObject({ ok: true, number_ids: ['n1'] });
    expect(syncLine).toHaveBeenCalledWith('notifications', NOW);
  });

  it('the kapso chat number keeps syncing its line', async () => {
    vi.stubEnv('WA_CHAT_PROVIDER', 'kapso');
    numberRef.mockResolvedValueOnce(ref({ purpose: 'chat', provider: 'kapso' }));
    expect(await syncByLine(deps, 'n1', NOW)).toMatchObject({ line: 'chat', ok: true });
    expect(syncLine).toHaveBeenCalledWith('chat', NOW);
  });
});
