import { formFrom, renewalForm, type FormPrefill } from './form-prefill';
import { INITIAL_FORM } from './subscribe-form';

test('after a booking: its package size and lesson length prefill the plan', () => {
  expect(formFrom({ pkg: '12', minutes: '60' })).toMatchObject({ plan: 'standard', duration: '60' });
  expect(formFrom({ pkg: '28', minutes: '30' })).toMatchObject({ plan: 'bulk', duration: '30' });
  expect(formFrom({ pkg: '4', minutes: '90' })).toMatchObject({ plan: 'weekly', duration: '90' });
  expect(formFrom({ pkg: '4', minutes: '30' })).toMatchObject({ plan: 'weekly', duration: '30' });
  // Only weekly has 90 minutes; another plan opens on its default.
  expect(formFrom({ pkg: '12', minutes: '90' })).toMatchObject({ plan: 'standard', duration: '45' });
  expect(formFrom({ plan: 'weekly' })).toMatchObject({ plan: 'weekly', duration: '90' });
  expect(formFrom({})).toEqual(INITIAL_FORM);
});

test('a renewal: plan, custom count, minutes, discount and country all carry over', () => {
  expect(formFrom({ plan: 'custom', count: '14', minutes: '30', discount: '12.5', country: 'AE' })).toEqual({
    plan: 'custom',
    count: 14,
    duration: '30',
    discount: '12.5',
    country: 'AE',
  });
  expect(formFrom({ plan: 'premium', minutes: '60', discount: '10' })).toEqual({
    ...INITIAL_FORM,
    plan: 'premium',
    duration: '60',
    discount: '10',
  });
});

test('the plan wins over a booking size', () => {
  expect(formFrom({ plan: 'starter', pkg: '12' }).plan).toBe('starter');
});

test.each<[string, FormPrefill]>([
  ['plan', { plan: 'gold' }],
  ['count below the range', { plan: 'custom', count: '0' }],
  ['count above the range', { plan: 'custom', count: '61' }],
  ['fractional count', { plan: 'custom', count: '2.5' }],
  ['non-numeric count', { plan: 'custom', count: 'ten' }],
  ['discount above 100', { discount: '150' }],
  ['negative discount', { discount: '-5' }],
  ['empty discount', { discount: '' }],
  ['country outside the five', { country: 'EG' }],
])('an invalid %s keeps the default', (_name, params) => {
  const plan = params.plan === 'custom' ? 'custom' : INITIAL_FORM.plan;
  expect(formFrom(params)).toEqual({ ...INITIAL_FORM, plan });
});

test('renewalForm: the renewal seed as the form; no country = the guardian\'s', () => {
  expect(renewalForm({ pkg: 'premium', count: 10, duration: 60, discount: 10, country: 'AE' })).toEqual({
    plan: 'premium',
    count: 10,
    duration: '60',
    discount: '10',
    country: 'AE',
  });
  expect(renewalForm({ pkg: 'custom', count: 14, duration: 30, discount: 0, country: '' })).toMatchObject({ plan: 'custom', count: 14, country: 'guardian' });
});

test('minutes no package is sold at leave the length open, never the usual one', () => {
  expect(formFrom({ plan: 'standard', minutes: '40' })).toEqual({ ...INITIAL_FORM, duration: null });
  expect(formFrom({ plan: 'weekly', minutes: '50' }).duration).toBeNull();
  const seed = { pkg: 'standard', count: 10, duration: null, discount: 0, country: '' } as const;
  expect(renewalForm(seed)).toMatchObject({ plan: 'standard', duration: null });
});
