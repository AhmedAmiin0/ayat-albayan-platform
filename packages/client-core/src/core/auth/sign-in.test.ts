import { describe, expect, it } from 'vitest';
import { ApiError } from '../http';
import { answeringCall, parsedCall } from '../http/testing/answering-call';
import { isEmailIdentifier, signInApi, signInError } from './sign-in';
import { signInErrorSchema } from './sign-in-errors.schemas';

describe('signInApi (docs/30 §6)', () => {
  it('calls the public routes with their bodies', async () => {
    const calls = parsedCall();
    calls.onRead(() => ({ available: true }));
    const answers: Record<string, unknown> = {
      '/auth/code/verify': { token_hash: 'h', type: 'magiclink' },
      '/auth/staff-code/verify': { token_hash: 'h', type: 'magiclink' },
      '/auth/login': { access_token: 'a', refresh_token: 'r', expires_in: 60, expires_at: null },
    };
    calls.onWrite(({ path }) => answers[path]);
    const api = signInApi(calls.call);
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
    expect(calls.reads()).toEqual([{ method: 'GET', path: '/auth/code/status' }]);
    const post = (path: string, body: unknown) => ({ method: 'POST', path, body });
    expect(calls.writes()).toEqual([
      post('/auth/code/request', { phone: '+966500000001' }),
      post('/auth/code/verify', { phone: '+966500000001', code: '123456' }),
      post('/auth/login', { username: 'AB-1234', password: 'secret-1' }),
      post('/auth/password/forgot', { identifier: 'omar' }),
      post('/auth/password/reset', { identifier: 'omar', code: '123456', password: 'secret-2' }),
      post('/auth/staff-code/request', { phone: '+966500000002' }),
      post('/auth/staff-code/verify', { phone: '+966500000002', code: '654321' }),
      { method: 'PUT', path: '/me/setup', body: { email: 't@example.com', password: 'secret-3' } },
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
    const api = signInApi(answeringCall({ action_link: 'https://example.com' }).call);
    await expect(
      api.staffCodes.verify({ phone: '+966500000002', code: '123456' }),
    ).rejects.toThrow();
  });

  it('refuses a login answer without its refresh token', async () => {
    const api = signInApi(answeringCall({ access_token: 'a', expires_in: 60 }).call);
    const login = api.login({ username: 'omar', password: 'secret-1' });
    await expect(login).rejects.toMatchObject({ body: { code: 'bad_response' } });
  });
});
