import { accountRoutes } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../http';
import { checkedRouteForm } from '..';

const route = accountRoutes.password;
const FIELDS = ['current_password', 'new_password', 'confirm'];
const formApi = { fieldInfo: Object.fromEntries(FIELDS.map((n) => [n, { instance: {} }])) };
const EMPTY = { current_password: '', new_password: '', confirm: '' };
const FILLED = { current_password: 'old-pass', new_password: 'new-pass-1', confirm: 'new-pass-1' };

interface Submit {
  value: typeof EMPTY;
  send: () => Promise<unknown>;
  check?: () => { path: string; message: string }[];
}

function submit({ value, send, check = () => [] }: Submit) {
  const codeFields = { wrong_password: 'current_password' };
  const options = checkedRouteForm({ route, defaultValues: EMPTY, send, check, codeFields });
  return options.validators.onSubmitAsync({ value, formApi });
}

describe('checkedRouteForm', () => {
  it('keeps the default values, fields outside the body too', () => {
    const options = checkedRouteForm({
      route,
      defaultValues: EMPTY,
      send: vi.fn(),
      check: vi.fn(),
    });
    expect(options.defaultValues).toEqual(EMPTY);
  });

  it('the check runs first: its issues show under their fields and nothing is sent', async () => {
    const send = vi.fn();
    const check = () => [{ path: 'confirm', message: 'mismatch' }];
    const errors = await submit({ value: FILLED, send, check });
    expect(errors).toEqual({ fields: { confirm: [{ path: 'confirm', message: 'mismatch' }] } });
    expect(send).not.toHaveBeenCalled();
  });

  it('with the check passed, the body schema still decides', async () => {
    const send = vi.fn();
    const errors = await submit({ value: EMPTY, send });
    expect(errors?.fields.current_password?.[0]).toMatchObject({ message: 'password_required' });
    expect(send).not.toHaveBeenCalled();
  });

  it('a sendable form sends only the body, once', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    await expect(submit({ value: FILLED, send })).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ current_password: 'old-pass', new_password: 'new-pass-1' });
  });

  it('a domain code the form places shows under its field', async () => {
    const send = vi.fn().mockRejectedValue(new ApiError(400, { code: 'wrong_password' }));
    expect(await submit({ value: FILLED, send })).toEqual({
      fields: { current_password: [{ path: 'current_password', message: 'wrong_password' }] },
    });
  });

  it('any other domain code stays on the form line', async () => {
    const send = vi.fn().mockRejectedValue(new ApiError(409, { code: 'phone_taken' }));
    expect(await submit({ value: FILLED, send })).toEqual({
      fields: {},
      form: { '': [{ message: 'phone_taken' }] },
    });
  });
});
