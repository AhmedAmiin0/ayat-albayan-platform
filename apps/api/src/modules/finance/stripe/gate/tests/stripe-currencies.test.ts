import { describe, expect, it, vi } from 'vitest';
import type { StripeApi, StripeClients } from '@/modules/finance/stripe/gate/stripe-clients';
import { StripeCurrencies } from '@/modules/finance/stripe/gate/stripe-currencies';

const DAY = 86_400_000;
const T0 = Date.parse('2026-11-29T14:00:00Z');

function setup(spec: unknown = { supported_payment_currencies: ['usd', 'sar', 'aed', 'qar'] }) {
  const api = {
    accounts: { retrieveCurrent: vi.fn(async () => ({ id: 'acct_1', country: 'US' })) },
    countrySpecs: { retrieve: vi.fn(async () => spec) },
  };
  const clients = { client: vi.fn(async () => api as unknown as StripeApi) };
  return { api, clients, currencies: new StripeCurrencies(clients as unknown as StripeClients) };
}

describe('StripeCurrencies: what the account can charge, from its own country spec', () => {
  it('a US account charges SAR, AED, QAR and USD but not OMR or KWD', async () => {
    const { currencies, api } = setup();
    for (const c of ['SAR', 'AED', 'QAR', 'USD'] as const) expect(await currencies.canCharge(c, T0)).toBe(true);
    for (const c of ['OMR', 'KWD'] as const) expect(await currencies.canCharge(c, T0)).toBe(false);
    expect(api.countrySpecs.retrieve).toHaveBeenCalledWith('US');
  });

  it('reads Stripe once a day', async () => {
    const { currencies, api } = setup();
    await currencies.canCharge('OMR', T0);
    await currencies.canCharge('SAR', T0 + DAY - 1);
    expect(api.accounts.retrieveCurrent).toHaveBeenCalledTimes(1);
    await currencies.canCharge('SAR', T0 + DAY + 1);
    expect(api.accounts.retrieveCurrent).toHaveBeenCalledTimes(2);
  });

  it('an account that supports OMR charges it', async () => {
    const { currencies } = setup({ supported_payment_currencies: ['omr', 'sar'] });
    expect(await currencies.canCharge('OMR', T0)).toBe(true);
  });

  it('when the country spec read fails the static set applies: OMR cannot be charged', async () => {
    const { currencies, api } = setup();
    api.countrySpecs.retrieve.mockRejectedValue(new Error('permission denied'));
    expect(await currencies.canCharge('OMR', T0)).toBe(false);
    expect(await currencies.canCharge('SAR', T0)).toBe(true);
    expect(await currencies.canCharge('KWD', T0)).toBe(true);
  });

  it('an answer that is not a country spec falls back too, and no key falls back without a call', async () => {
    expect(await setup({ nothing: true }).currencies.canCharge('OMR', T0)).toBe(false);
    const { currencies, clients } = setup();
    clients.client.mockRejectedValue(new Error('stripe_not_configured'));
    expect(await currencies.canCharge('OMR', T0)).toBe(false);
  });

  it('a failed read is retried after ten minutes, not a day', async () => {
    const { currencies, api } = setup();
    api.accounts.retrieveCurrent.mockRejectedValueOnce(new Error('timeout'));
    await currencies.canCharge('OMR', T0);
    await currencies.canCharge('OMR', T0 + 60_000);
    expect(api.accounts.retrieveCurrent).toHaveBeenCalledTimes(1);
    expect(await currencies.canCharge('OMR', T0 + 11 * 60_000)).toBe(false);
    expect(api.accounts.retrieveCurrent).toHaveBeenCalledTimes(2);
  });
});
