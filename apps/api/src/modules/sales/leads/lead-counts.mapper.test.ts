import { describe, expect, it } from 'vitest';
import { leadCountsArgs } from './lead-counts.mapper';

const NONE = new Set<string>();
const ASSIGNEE = '00000000-0000-4000-8000-000000000009';

describe('leadCountsArgs: the counts read the same rows GET /leads lists', () => {
  it('passes no filter for an empty query', () => {
    expect(leadCountsArgs({}, NONE)).toEqual({});
  });

  it('keeps the source and a salesperson, or asks for nobody', () => {
    expect(leadCountsArgs({ source: 'referral', assignee: ASSIGNEE }, NONE)).toEqual({
      p_source: 'referral',
      p_assignee: ASSIGNEE,
    });
    expect(leadCountsArgs({ assignee: 'none' }, NONE)).toEqual({ p_unassigned: true });
  });

  it('searches phone digits as the list does, else the name', () => {
    expect(leadCountsArgs({ q: '0552147730' }, NONE)).toEqual({ p_phone: '552147730' });
    expect(leadCountsArgs({ q: ' Sara ' }, NONE)).toEqual({ p_name: 'Sara' });
  });

  it('drops a blank search and the or() syntax the list strips', () => {
    expect(leadCountsArgs({ q: '   ' }, NONE)).toEqual({});
    expect(leadCountsArgs({ q: 'a,b)' }, NONE).p_name).not.toMatch(/[,)]/);
  });

  it('leaves out the academy own numbers', () => {
    const own = new Set(['+966500000001']);
    expect(leadCountsArgs({}, own)).toEqual({ p_exclude: ['+966500000001'] });
  });
});
