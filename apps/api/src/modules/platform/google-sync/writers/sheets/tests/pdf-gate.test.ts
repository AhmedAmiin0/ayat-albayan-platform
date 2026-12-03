import { describe, expect, it } from 'vitest';
import { item } from '@/modules/platform/google-sync/google-sync.fakes';
import type { SiblingItem } from '@/modules/platform/google-sync/sync/google-items.types';
import { pdfGate } from '@/modules/platform/google-sync/writers/sheets/pdf-gate';

const pdf = (over: Partial<SiblingItem>): SiblingItem => ({
  state: 'synced',
  google_id: 'file-1',
  google_parent_id: 'folder-1',
  skip_reason: null,
  ...over,
});

describe('pdfGate', () => {
  it('is ready with the file id once the PDF is synced', () => {
    expect(pdfGate(item(), pdf({}))).toEqual({ kind: 'ready', fileId: 'file-1' });
  });

  it('waits without an attempt while the PDF is missing or queued', () => {
    for (const sibling of [null, pdf({ state: 'pending' })]) {
      const gate = pdfGate(item({ attempts: 2 }), sibling);
      expect(gate).toMatchObject({ kind: 'wait', result: { state: 'retry', attempts: 2 } });
    }
  });

  it('is skipped with the PDF for a known skip reason', () => {
    const gate = pdfGate(item(), pdf({ state: 'skipped', skip_reason: 'student_unmapped' }));
    expect(gate).toEqual({
      kind: 'wait',
      result: { state: 'skipped', reason: 'student_unmapped' },
    });
  });

  it('fails while the PDF failed, is gone, has no id or an unknown skip reason', () => {
    const cases = [
      pdf({ state: 'failed' }),
      pdf({ state: 'gone' }),
      pdf({ google_id: null }),
      pdf({ state: 'skipped', skip_reason: 'unknown' }),
    ];
    for (const sibling of cases) {
      const result = { state: 'failed', error: 'pdf_not_synced', attempts: 1 };
      expect(pdfGate(item({ attempts: 1 }), sibling)).toEqual({ kind: 'wait', result });
    }
  });
});
