import type { PapersChip as Chip } from '@ab/shared';
import { aPaperKind } from '@ab/shared/testing';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PapersChip } from './PapersChip';

const kind = aPaperKind('residence').build();
const toneOf = (chip: Chip) =>
  render(<PapersChip chip={chip} />)
    .container.querySelector('[data-tone]')
    ?.getAttribute('data-tone');

describe('PapersChip: how loud each state is', () => {
  it.each([
    [{ state: 'complete' }, 'ok'],
    [{ state: 'missing', count: 1 }, 'bad'],
    [{ state: 'ended', kind }, 'bad'],
    [{ state: 'ending', kind, days_left: 3 }, 'act'],
    [{ state: 'past_keep', count: 2 }, 'neutral'],
  ] as const)('%o is %s', (chip, tone) => {
    expect(toneOf(chip)).toBe(tone);
  });
});
