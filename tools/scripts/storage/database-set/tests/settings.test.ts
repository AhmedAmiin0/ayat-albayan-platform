import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { configValue, readToml } from '../testing/config-toml.ts';
import { compose, envLines, setFile } from '../testing/set.ts';

const settings = envLines(setFile('settings.env'));
const MEGABYTE = 1_048_576;

const same = (value: unknown): string => String(value);
const turned = (value: unknown): string => String(!z.boolean().parse(value));
const list = (value: unknown): string => z.array(z.string()).parse(value).join(',');
const bytes = (value: unknown): string =>
  String(Number.parseInt(z.string().endsWith('MiB').parse(value), 10) * MEGABYTE);

const PAIRS: readonly (readonly [string, string, (value: unknown) => string])[] = [
  ['GOTRUE_DISABLE_SIGNUP', 'auth.enable_signup', turned],
  ['GOTRUE_SITE_URL', 'auth.site_url', same],
  ['GOTRUE_URI_ALLOW_LIST', 'auth.additional_redirect_urls', list],
  ['GOTRUE_JWT_EXP', 'auth.jwt_expiry', same],
  ['GOTRUE_SECURITY_REFRESH_TOKEN_ROTATION_ENABLED', 'auth.enable_refresh_token_rotation', same],
  ['GOTRUE_SECURITY_REFRESH_TOKEN_REUSE_INTERVAL', 'auth.refresh_token_reuse_interval', same],
  ['GOTRUE_SECURITY_MANUAL_LINKING_ENABLED', 'auth.enable_manual_linking', same],
  ['GOTRUE_PASSWORD_MIN_LENGTH', 'auth.minimum_password_length', same],
  ['GOTRUE_EXTERNAL_EMAIL_ENABLED', 'auth.email.enable_signup', same],
  ['GOTRUE_EXTERNAL_PHONE_ENABLED', 'auth.sms.enable_signup', same],
  ['GOTRUE_EXTERNAL_ANONYMOUS_USERS_ENABLED', 'auth.enable_anonymous_sign_ins', same],
  ['GOTRUE_MAILER_AUTOCONFIRM', 'auth.email.enable_confirmations', turned],
  ['GOTRUE_MAILER_SECURE_EMAIL_CHANGE_ENABLED', 'auth.email.double_confirm_changes', same],
  ['GOTRUE_MAILER_OTP_LENGTH', 'auth.email.otp_length', same],
  ['GOTRUE_MAILER_OTP_EXP', 'auth.email.otp_expiry', same],
  ['GOTRUE_SMTP_MAX_FREQUENCY', 'auth.email.max_frequency', same],
  ['GOTRUE_MFA_TOTP_ENROLL_ENABLED', 'auth.mfa.totp.enroll_enabled', same],
  ['GOTRUE_MFA_TOTP_VERIFY_ENABLED', 'auth.mfa.totp.verify_enabled', same],
  ['GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_ENABLED', 'auth.hook.custom_access_token.enabled', same],
  ['GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_URI', 'auth.hook.custom_access_token.uri', same],
  ['GOTRUE_RATE_LIMIT_TOKEN_REFRESH', 'auth.rate_limit.token_refresh', same],
  ['GOTRUE_RATE_LIMIT_VERIFY', 'auth.rate_limit.token_verifications', same],
  ['GOTRUE_RATE_LIMIT_OTP', 'auth.rate_limit.sign_in_sign_ups', same],
  ['GOTRUE_RATE_LIMIT_EMAIL_SENT', 'auth.rate_limit.email_sent', same],
  ['PGRST_DB_SCHEMAS', 'api.schemas', list],
  ['PGRST_DB_EXTRA_SEARCH_PATH', 'api.extra_search_path', list],
  ['PGRST_DB_MAX_ROWS', 'api.max_rows', same],
  ['FILE_SIZE_LIMIT', 'storage.file_size_limit', bytes],
];

for (const [name, key, written] of PAIRS)
  test(`the set and config.toml say the same: ${name}`, () => {
    assert.equal(settings[name], written(configValue(key)));
  });

test('the limits of sign-in count each person by the address the gateway saw', () => {
  assert.equal(settings.GOTRUE_RATE_LIMIT_HEADER, 'X-Client-Address');
});

test('pictures are never made here: the part that makes them is left out', () => {
  assert.equal(settings.ENABLE_IMAGE_TRANSFORMATION, 'false');
});

test('no secret stands in the settings, and none is given twice', () => {
  const secret = /PASSWORD$|SECRET|KEYS?$|JWKS|DATABASE_URL|DB_URI|TOKEN$/;
  assert.deepEqual(
    Object.keys(settings).filter((name) => secret.test(name)),
    [],
  );
  const given = Object.values(compose.services).flatMap(({ environment }) =>
    Object.keys(environment),
  );
  assert.deepEqual(
    given.filter((name) => name in settings),
    [],
  );
});

test('only the parts that need them read the settings', () => {
  const readers = Object.entries(compose.services).filter(([, { env_file }]) => env_file.length);
  assert.deepEqual(readers.map(([name]) => name).sort(), ['auth', 'rest', 'storage']);
});

test('nothing of config.toml is read from the block of the live project on', () => {
  const text =
    '[auth]\na = 1\n[remotes.x]\nproject_id = "p"\n[remotes.x.auth]\na = 2\n[db]\nb = 3\n';
  assert.deepEqual(readToml(text), { 'auth.a': '1' });
});
