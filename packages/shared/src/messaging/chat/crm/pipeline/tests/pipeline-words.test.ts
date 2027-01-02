import { describe, expect, it } from 'vitest';
import ar from '../../../../../../i18n/ar.json' with { type: 'json' };
import en from '../../../../../../i18n/en.json' with { type: 'json' };
import { PIPELINE_MOVE_ERRORS } from '../pipeline-move.schemas';
import { PIPELINE_LOCKS, PIPELINE_MOVE_REASONS } from '../pipeline-moves.schemas';

const ERRORS = PIPELINE_MOVE_ERRORS.filter((c) => c !== 'move_refused' && c !== 'needs_confirm');

describe('the pipeline words', () => {
  it.each([
    ['ar', ar],
    ['en', en],
  ])('%s words every reason, lock and error', (_lang, words) => {
    const p = words.crm.pipeline;
    for (const reason of PIPELINE_MOVE_REASONS) expect(p.reasons[reason]).toBeTruthy();
    for (const lock of PIPELINE_LOCKS) expect(p.locked[lock]).toBeTruthy();
    for (const code of ERRORS) expect(p.errors[code]).toBeTruthy();
  });

  it('keeps the move label of pipeline.move for leads and deals', () => {
    expect(JSON.stringify(ar)).toContain('نقل العملاء والصفقات بين المراحل');
    expect(JSON.stringify(en)).toContain('Move leads and deals between stages');
  });
});
