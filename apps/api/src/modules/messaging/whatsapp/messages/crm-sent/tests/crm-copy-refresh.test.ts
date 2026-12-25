import { afterEach, describe, expect, it, vi } from 'vitest';
import { beatAfter } from '@/common/jobs/testing/beat-after.test-util';
import { setNumbersOverlay, type OverlayNumber } from '@/common/configuration/integrations/numbers-overlay';
import { syncLine } from '@/modules/messaging/whatsapp/templates/sync/template-line-sync';
import {
  WaError, type MetaTemplate, type WhatsappLines,
} from '@/modules/messaging/whatsapp/whatsapp.types';
import type { TemplateRegistry } from '@/modules/messaging/whatsapp/templates/catalog/template.registry';
import type { TemplatesRepo } from '@/modules/messaging/whatsapp/templates/catalog/templates.repo';
import { TemplateVerifier } from '@/modules/messaging/whatsapp/templates/sync/template-verifier';
import type { CrmCopiesRepo } from '@/modules/messaging/whatsapp/messages/crm-sent/crm-copies.repo';
import { CrmCopyRefresh } from '@/modules/messaging/whatsapp/messages/crm-sent/crm-copy-refresh.job';
import { sentOnCrm } from '@/modules/messaging/whatsapp/messages/crm-sent/crm-sent-template';

// The copy fills without a manual sync: the daily job and the crm line's own sync.

const NOW = new Date('2026-11-07T08:00:00Z');
const LIST: MetaTemplate[] = [];
const client = (configured: boolean, getTemplates = vi.fn(async () => LIST)) =>
  ({ configured: () => configured, getTemplates });
type Client = ReturnType<typeof client>;
const lines = (n: Client, c = client(false)) =>
  ({ notifications: n, chat: c }) as unknown as WhatsappLines;
const copies = () => ({ save: vi.fn(async () => 0) });

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  setNumbersOverlay(null);
});

const verifier = (n: Client, c: ReturnType<typeof copies>, chat?: Client) => {
  const queries = {} as unknown as TemplatesRepo;
  const catalog = {} as unknown as TemplateRegistry;
  return new TemplateVerifier(queries, lines(n, chat), catalog, c as unknown as CrmCopiesRepo);
};

describe('CrmCopyRefresh', () => {
  it('one GET per configured crm line, saved', async () => {
    vi.stubEnv('WA_PROVIDER', 'crm');
    const n = client(true);
    const c = copies();
    expect(await new CrmCopyRefresh(verifier(n, c)).runOnce(NOW)).toEqual(['notifications']);
    expect(n.getTemplates).toHaveBeenCalledTimes(1);
    expect(c.save).toHaveBeenCalledWith(LIST, NOW);
  });

  it('a meta line is never read; a failed read is logged, never thrown', async () => {
    vi.stubEnv('WA_PROVIDER', 'meta');
    const n = client(true);
    expect(await new CrmCopyRefresh(verifier(n, copies())).runOnce(NOW)).toEqual([]);
    expect(n.getTemplates).not.toHaveBeenCalled();
    vi.stubEnv('WA_PROVIDER', 'crm');
    const failing = client(true, vi.fn(async () => Promise.reject(new Error('down'))));
    await expect(new CrmCopyRefresh(verifier(failing, copies())).runOnce(NOW)).resolves.toEqual([]);
  });
});

describe('two crm lines', () => {
  it('the second is copied although the first could not be read', async () => {
    vi.stubEnv('WA_PROVIDER', 'crm');
    vi.stubEnv('WA_CHAT_PROVIDER', 'crm');
    const down = new WaError('down', { code: null, status: 500 });
    const first = client(true, vi.fn(async () => Promise.reject(down)));
    const c = copies();
    const job = new CrmCopyRefresh(verifier(first, c, client(true)));
    await expect(job.runOnce(NOW)).resolves.toEqual([]);
    expect(c.save).toHaveBeenCalledTimes(1);
  });
});

describe('what the heartbeat says of a refresh', () => {
  const down = new WaError('crm answered 500', { code: null, status: 500 });
  const noTemplates = new WaError('no /templates', { code: null, status: 404, unsupported: 'crm' });
  const failing = (e: Error) => client(true, vi.fn(async () => Promise.reject(e)));
  const beatOf = (n: Client, c = copies()) => {
    vi.stubEnv('WA_PROVIDER', 'crm');
    return beatAfter(new CrmCopyRefresh(verifier(n, c)), 300_000);
  };

  it('a CRM that did not give its list is no success', async () => {
    const beat = await beatOf(failing(down));
    expect(beat).toMatchObject({ lastOkAt: null, lastError: expect.stringContaining('notifications') });
  });

  it('a copy that could not be written is no success', async () => {
    const beat = await beatOf(client(true), {
      save: vi.fn(async () => Promise.reject(new Error('disk full'))),
    });
    expect(beat).toMatchObject({ lastOkAt: null, lastError: expect.stringContaining('disk full') });
  });

  it('a CRM without a list of templates has nothing to copy: a success', async () => {
    const beat = await beatOf(failing(noTemplates));
    expect(beat).toMatchObject({ lastOkAt: expect.any(Number), lastError: null });
  });
});

describe('syncLine on a crm line («مزامنة», the boot check)', () => {
  it('keeps the CRM list as our copy; a meta line keeps none', async () => {
    const queries = { all: vi.fn(async () => []), update: vi.fn(), insert: vi.fn() };
    const log = { warn: vi.fn() };
    vi.stubEnv('WA_PROVIDER', 'crm');
    const c = copies();
    await syncLine({ queries, lines: lines(client(true)), log, copies: c }, 'notifications', NOW);
    expect(c.save).toHaveBeenCalledWith(LIST, NOW);
    vi.stubEnv('WA_PROVIDER', 'meta');
    const m = copies();
    await syncLine({ queries, lines: lines(client(true)), log, copies: m }, 'notifications', NOW);
    expect(m.save).not.toHaveBeenCalled();
  });
});

describe('sentOnCrm', () => {
  it('module mode: the row\'s number decides, whatever the line env says', () => {
    vi.stubEnv('WA_PROVIDER', 'meta');
    const crm = { id: 'n1', env: { provider: 'crm' } } as unknown as OverlayNumber;
    setNumbersOverlay({ values: {}, numberIds: {}, numbers: [crm] });
    expect(sentOnCrm({ number_id: 'n1', line: 'notifications' })).toBe(true);
    expect(sentOnCrm({ number_id: null, line: 'notifications' })).toBe(false);
    expect(sentOnCrm({ number_id: 'gone', line: 'chat' })).toBe(false);
  });
});
