import { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CrmContactImportJob } from '@/modules/messaging/numbers/crm/contacts/import/crm-contact-import.job';
import type { CrmImportApplier } from '@/modules/messaging/numbers/crm/contacts/import/crm-import.applier';
import type { CrmImportPlanner } from '@/modules/messaging/numbers/crm/contacts/import/crm-import.planner';
import type {
  CrmImportRecord,
  CrmImportsRepo,
} from '@/modules/messaging/numbers/crm/contacts/store';
import type { CrmSectionGate } from '@/modules/messaging/numbers/crm/gate';

const RECORD: CrmImportRecord = {
  ...{ id: 'i', created_by: 'u', file_name: 'a.csv', status: 'running', columns: ['phone'] },
  ...{ row_count: 1, settings: { mapping: [{ kind: 'phone' }] }, totals: {} },
  ...{ created_at: '2026-12-20T08:00:00.000Z', finished_at: null },
};

function job(on: boolean) {
  const imports = {
    running: vi.fn(() => Promise.resolve([RECORD])),
    finish: vi.fn(),
    fail: vi.fn(),
  };
  const planner = { plan: vi.fn(() => Promise.reject(new Error('cell +966500000101'))) };
  const built = new CrmContactImportJob(
    { on: vi.fn(() => Promise.resolve(on)) } as unknown as CrmSectionGate,
    imports as unknown as CrmImportsRepo,
    planner as unknown as CrmImportPlanner,
    { apply: vi.fn() } as unknown as CrmImportApplier,
  );
  return { built, imports };
}

describe('CrmContactImportJob', () => {
  it('skips everything while the contacts section is off', async () => {
    const { built, imports } = job(false);
    await built.runOnce();
    expect(imports.running).not.toHaveBeenCalled();
  });

  it('a failed run is marked failed, never finished, and its log names no cell', async () => {
    const { built, imports } = job(true);
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    await built.runOnce();
    expect(imports.fail).toHaveBeenCalledWith('i');
    expect(imports.finish).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.flat().join(' ')).not.toContain('+966');
  });
});
