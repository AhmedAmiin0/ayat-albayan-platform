import { describe, expect, it } from 'vitest';
import { automationDetailSchema, automationRunSchema } from '../../../../messaging';
import { anAutomation, aRun } from '../index';

describe('the automation builders', () => {
  it('build answers the contracts accept', () => {
    const on = anAutomation().on().build();
    expect(automationDetailSchema.parse(on)).toEqual(on);
    expect(on).toMatchObject({ state: 'on', live_no: 1, trigger_kind: 'tag_added' });
    expect(anAutomation().stopped().build().stop_reason).toBe('too_many_starts');
    expect(anAutomation().imported().build().imported).toBe(true);
    const run = aRun().endedBy('replied').test().nameHidden().build();
    expect(automationRunSchema.parse(run)).toEqual(run);
    expect(aRun().done().build()).toMatchObject({ state: 'done', next_step: null });
  });
});
