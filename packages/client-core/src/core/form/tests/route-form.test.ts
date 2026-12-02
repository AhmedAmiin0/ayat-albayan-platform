import { accountRoutes } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../http';
import { routeForm } from '..';

const route = accountRoutes.updateProfile;

function formApi(...mounted: string[]) {
  return { fieldInfo: Object.fromEntries(mounted.map((n) => [n, { instance: {} }])) };
}

interface Submit {
  value: object;
  send: () => Promise<unknown>;
  mounted: string[];
}

function submit({ value, send, mounted }: Submit) {
  const options = routeForm({ route, defaultValues: { full_name: '' }, send });
  return options.validators.onSubmitAsync({ value, formApi: formApi(...mounted) });
}

const NAME = ['full_name'];
const EMPTY = { message: 'empty_update' };
const PASSWORD = { message: 'password_required' };

describe('routeForm', () => {
  it('keeps the default values', () => {
    const send = vi.fn();
    expect(routeForm({ route, defaultValues: { full_name: 'x' }, send }).defaultValues).toEqual({
      full_name: 'x',
    });
  });

  it('an invalid body returns field errors and never sends', async () => {
    const send = vi.fn();
    const errors = await submit({ value: { full_name: 'A' }, send, mounted: NAME });
    expect(errors?.fields.full_name?.[0]).toMatchObject({
      message: 'name_too_short',
      code: 'too_small',
    });
    expect(errors?.form).toBeUndefined();
    expect(send).not.toHaveBeenCalled();
  });

  it('a valid body sends the parsed output once and resolves undefined', async () => {
    const send = vi.fn().mockResolvedValue({});
    await expect(
      submit({ value: { full_name: ' Ali ' }, send, mounted: NAME }),
    ).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ full_name: 'Ali' });
  });

  it('a refused send returns its failure errors', async () => {
    const send = vi.fn().mockRejectedValue(new ApiError(409, { code: 'phone_taken' }));
    expect(await submit({ value: { full_name: 'Ali' }, send, mounted: NAME })).toEqual({
      fields: {},
      form: { '': [{ message: 'phone_taken' }] },
    });
  });

  it('a root issue goes to the form line only', async () => {
    const errors = await submit({ value: {}, send: vi.fn(), mounted: NAME });
    expect(errors).toEqual({ fields: {}, form: { '': [expect.objectContaining(EMPTY)] } });
  });

  it('an unmounted path goes to the form line only', async () => {
    const value = { phone_e164: '+201001234567' };
    const errors = await submit({ value, send: vi.fn(), mounted: NAME });
    expect(errors).toEqual({
      fields: {},
      form: { current_password: [expect.objectContaining(PASSWORD)] },
    });
  });

  it('a mounted field takes its issue under the field', async () => {
    const errors = await submit({
      value: { phone_e164: '+201001234567' },
      send: vi.fn(),
      mounted: ['current_password'],
    });
    expect(errors?.fields.current_password?.[0]).toMatchObject({ message: 'password_required' });
    expect(errors?.form).toBeUndefined();
  });
});
