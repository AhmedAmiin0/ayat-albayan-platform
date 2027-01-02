import type { SubscriptionPricing } from '@ab/money';
import { HttpException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LinkCharge } from '@/modules/finance/stripe/links/link-charge';
import { renewalInput } from '@/modules/finance/stripe/renewals/plan';
import { RenewalQuotes } from '@/modules/finance/stripe/renewals/send';
import { packageView, SAUDI_QUOTE } from '@/modules/finance/stripe/testing/renewal.fakes';

vi.mock('@/modules/finance/stripe/renewals/plan', () => ({ renewalInput: vi.fn() }));

const WEEKLY: SubscriptionPricing = { tier: 'weekly', duration: 90, discount: 0 };
const finished = packageView();
const charge = { quote: vi.fn() };
const quotes = new RenewalQuotes(charge as unknown as LinkCharge);

beforeEach(() => {
  vi.mocked(renewalInput).mockReset().mockReturnValue(WEEKLY);
  charge.quote.mockReset().mockResolvedValue(SAUDI_QUOTE);
});

describe('RenewalQuotes.of', () => {
  it('asks what the finished package costs the same student today', async () => {
    expect(await quotes.of(finished)).toBe(SAUDI_QUOTE);
    expect(renewalInput).toHaveBeenCalledWith(finished);
    expect(charge.quote).toHaveBeenCalledWith({ studentId: finished.student.id, pricing: WEEKLY });
  });

  it('a package that is no longer sold has no price, and the calculator is not asked', async () => {
    vi.mocked(renewalInput).mockReturnValue(null);
    expect(await quotes.of(finished)).toBeNull();
    expect(charge.quote).not.toHaveBeenCalled();
  });

  it.each([400, 403, 404, 409])('a refusal (%i) is no price', async (status) => {
    charge.quote.mockRejectedValue(new HttpException('refused', status));
    expect(await quotes.of(finished)).toBeNull();
  });

  it('anything else is thrown, so the next run asks again', async () => {
    charge.quote.mockRejectedValueOnce(new HttpException('fx_unavailable', 503));
    await expect(quotes.of(finished)).rejects.toThrow('fx_unavailable');
    charge.quote.mockRejectedValueOnce(new Error('no database'));
    await expect(quotes.of(finished)).rejects.toThrow('no database');
  });
});
