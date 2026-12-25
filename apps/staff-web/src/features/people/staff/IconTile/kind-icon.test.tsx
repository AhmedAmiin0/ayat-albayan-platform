import { CONTRACT_STATES, PAPER_KIND_KEYS, STAFF_PAPER_STATES } from '@ab/shared';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { PapersChip } from '@/features/people/staff/PapersChip';
import { StatePill } from '@/features/people/staff/records/StatePill';
import { IconTile, kindIcon } from '.';

const glyphOf = (shown: ReactElement) =>
  render(shown).container.querySelector('path')?.getAttribute('d');

describe('the icon of a kind of paper', () => {
  it.each([...PAPER_KIND_KEYS, null])('%s: is no sign of how a paper stands', (key) => {
    const states = [...new Set([...STAFF_PAPER_STATES, ...CONTRACT_STATES])];
    const signs = [
      ...states.map((state) => glyphOf(<StatePill state={state} text="" />)),
      glyphOf(<PapersChip chip={{ state: 'missing', count: 1 }} />),
    ];
    const icon = glyphOf(<IconTile name={kindIcon({ key })} />);
    expect(icon).toBeTruthy();
    expect(signs).not.toContain(icon);
  });
});
