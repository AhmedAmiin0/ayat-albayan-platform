import { describe, expect, it, vi } from 'vitest';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { openSavedOf } from '@/features/sales/sales-money/subscribe/SalesSaveAlert/open-saved';

describe('openSavedOf', () => {
  it('continues with her open package of that id', () => {
    const onSaved = vi.fn();
    openSavedOf([student({ open: [OPEN_SUB] })], onSaved)(OPEN_SUB.id);
    expect(onSaved).toHaveBeenCalledWith(OPEN_SUB);
  });

  it('an id that is not one of her open packages does nothing', () => {
    const onSaved = vi.fn();
    openSavedOf([student({ open: [OPEN_SUB] })], onSaved)('other');
    expect(onSaved).not.toHaveBeenCalled();
  });
});
