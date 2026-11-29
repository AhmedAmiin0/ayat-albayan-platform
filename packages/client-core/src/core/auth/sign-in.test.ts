import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../http';
import { isEmailIdentifier, signInApi, signInError } from './sign-in';
import { signInErrorSchema } from './sign-in-errors.schemas';

describe('signInApi (docs/30 §6)', () => {
  it('calls the public routes with their bodies', async () => {
    const apiFetch = vi.fn().mockResolvedValue({ available: true });
    const answers: Record<string, unknown> = {
      '/auth/code/verify': { token_hash: 'h', type: 'magiclink' },
      '/auth/staff-code/verify': { token_hash: 'h', type: 'magiclink' },
      '/auth/login': { access_token: 'a', refresh_token: 'r', expires_in: 60, expires_at: null },
    };
    const apiSend = vi.fn().mockImplementation(async (_m: string, path: string) => answers[path]);
    const api = signInApi(callWith({ apiFetch, apiSend }));
    // An API without `staff` yet reads as «no staff codes».
    await expect(api.codeStatus()).resolves.toEqual({ available: true, staff: false });
    await api.requestCode('+966500000001');
    await api.verifyCode({ phone: '+966500000001', code: '123456' });
    await expect(api.login({ username: 'AB-1234', password: 'secret-1' })).resolves.toMatchObject({
      refresh_token: 'r',
    });
    await api.forgot({ identifier: 'omar' });
    await api.reset({ identifier: 'omar', code: '123456', password: 'secret-2' });
    await api.staffCodes.request('+966500000002');
    await api.staffCodes.verify({ phone: '+966500000002', code: '654321' });
    await api.setupAccount({ email: 't@example.com', password: 'secret-3' });
    expect(apiFetch).toHaveBeenCalledWith('/auth/code/status');
    expect(apiSend.mock.calls).toEqual([
      ['POST', '/auth/code/request', { phone: '+966500000001' }],
      ['POST', '/auth/code/verify', { phone: '+966500000001', code: '123456' }],
      ['POST', '/auth/login', { username: 'AB-1234', password: 'secret-1' }],
      ['POST', '/auth/password/forgot', { identifier: 'omar' }],
      [
        'POST',
        '/auth/password/reset',
        { identifier: 'omar', code: '123456', password: 'secret-2' },
      ],
      ['POST', '/auth/staff-code/request', { phone: '+966500000002' }],
      ['POST', '/auth/staff-code/verify', { phone: '+966500000002', code: '654321' }],
      ['PUT', '/me/setup', { email: 't@example.com', password: 'secret-3' }],
    ]);
  });

  it('sends an email to GoTrue, anything else to /auth/login', () => {
    expect(isEmailIdentifier('a@b.co')).toBe(true);
    expect(isEmailIdentifier('AB-1234')).toBe(false);
  });

  it('maps known failure codes and nothing else', () => {
    expect(signInError(new ApiError(401, { code: 'invalid_code' }))).toBe('invalid_code');
    expect(signInError(new ApiError(429, { code: 'too_many_requests' }))).toBe('too_many_requests');
    expect(signInError(new ApiError(400, { code: 'password_too_short', min: 8 }))).toBe(
      'password_too_short',
    );
    expect(signInError(new ApiError(500, { code: 'boom' }))).toBeNull();
    expect(signInError(new ApiError(500, null))).toBeNull();
    expect(signInError(new Error('x'))).toBeNull();
  });

  it('reads the code only from a string code of an api error', () => {
    expect(signInError(new ApiError(400, { code: 'password_blank' }))).toBe('password_blank');
    expect(signInError(new ApiError(400, { code: 7 }))).toBeNull();
    expect(signInError(new ApiError(400, 'invalid_code'))).toBeNull();
    expect(signInError({ body: { code: 'invalid_code' } })).toBeNull();
  });

  it('names every failure the sign-in screens translate', () => {
    expect(signInErrorSchema.options).toEqual([
      'invalid_code',
      'invalid_credentials',
      'phone_belongs_to_staff',
      'too_many_requests',
      'codes_unavailable',
      'password_too_short',
      'password_too_long',
      'password_blank',
    ]);
  });
});

describe('verify answers are parsed (rule 12)', () => {
  it('refuses anything but a token hash of type magiclink', async () => {
    const apiSend = vi.fn().mockResolvedValue({ action_link: 'https://example.com' });
    const api = signInApi(callWith({ apiFetch: vi.fn(), apiSend }));
    await expect(
      api.staffCodes.verify({ phone: '+966500000002', code: '123456' }),
    ).rejects.toThrow();
  });

  it('refuses a login answer without its refresh token', async () => {
    const apiSend = vi.fn().mockResolvedValue({ access_token: 'a', expires_in: 60 });
    const api = signInApi(callWith({ apiFetch: vi.fn(), apiSend }));
    const login = api.login({ username: 'omar', password: 'secret-1' });
    await expect(login).rejects.toMatchObject({ body: { code: 'bad_response' } });
  });
});
