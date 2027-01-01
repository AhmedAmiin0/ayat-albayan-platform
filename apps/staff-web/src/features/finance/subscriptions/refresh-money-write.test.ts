import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { studentKeys } from '@/features/people/keys';
import { MONEY_KEY, refreshMoneyWrite } from './api';

describe('refreshMoneyWrite', () => {
  it('a renewal, a package or a payment refreshes the money and the student’s status', async () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    await refreshMoneyWrite(client);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: MONEY_KEY });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: studentKeys.all });
  });

  it('a caller’s own money key replaces the default one, the students still refresh', async () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    await refreshMoneyWrite(client, ['sales', 'money']);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['sales', 'money'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: studentKeys.all });
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: MONEY_KEY });
  });
});
