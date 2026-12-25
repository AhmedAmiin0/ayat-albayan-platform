import { describe, expect, it } from 'vitest';
import { ASSISTANT_COMMISSION_STATUSES } from '../assistant/commission';
import { commissionStatusStyle, walletStateStyle } from './commission-status-style';

describe('commissionStatusStyle', () => {
  it('every commission status is mapped: earned settled, voided struck in the danger tone', () => {
    expect(Object.keys(commissionStatusStyle).sort()).toEqual(
      [...ASSISTANT_COMMISSION_STATUSES].sort(),
    );
    expect(commissionStatusStyle.earned).toEqual({ tone: 'ok', glyph: 'fill' });
    expect(commissionStatusStyle.voided).toEqual({ tone: 'bad', glyph: 'struck' });
  });
});

describe('walletStateStyle («محفظتي»)', () => {
  it('owed is hollow, in a statement half, paid settled, voided struck', () => {
    expect(walletStateStyle).toEqual({
      due: { tone: 'ok', glyph: 'hollow' },
      in_statement: { tone: 'neutral', glyph: 'half' },
      paid: { tone: 'ok', glyph: 'fill' },
      voided: { tone: 'neutral', glyph: 'struck' },
    });
  });
});
