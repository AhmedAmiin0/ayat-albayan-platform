import { expect, it } from 'vitest';
import { loadEnv } from '@/config/env/env';
import { compare, record } from '@/scripts/keep/index';
import { academy, serverOf, type Academy } from './keep.fakes';

// Every place keep watches, by what a change there does to a family or a teacher.

const env = loadEnv({ SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k' });

const TEMPLATE = { key: 'welcome', language: 'ar' };
const NUMBER = { id: 'n1' };
const REPLY = { id: 'r1' };
const SAVED = '2026-12-01T00:00:00+00:00';
const SAVED_AGAIN = '2026-12-02T00:00:00+00:00';

const linesOf = async (before: Academy, now: Academy) => {
  const kept = await record(env, serverOf({ ...academy(), ...before }));
  return (await compare({ env, before: kept }, serverOf({ ...academy(), ...now }))).lines;
};

interface Case {
  table: string;
  key: Record<string, string | number | boolean>;
  column: string;
  values: [unknown, unknown];
}

const CASES: Case[] = [
  { table: 'custom_config', key: { key: 'promo' }, column: 'value', values: [1, 2] },
  {
    table: 'integration_config',
    key: { key: 'WA_API_VERSION' },
    column: 'value',
    values: ['a', 'b'],
  },
  {
    table: 'translation_overrides',
    key: { key: 'app.name', locale: 'ar' },
    column: 'value',
    values: ['a', 'b'],
  },
  { table: 'message_templates', key: TEMPLATE, column: 'status', values: ['approved', 'missing'] },
  { table: 'message_templates', key: TEMPLATE, column: 'body_ar', values: ['a', 'b'] },
  {
    table: 'message_template_numbers',
    key: { template_key: 'welcome', number_id: 'n1' },
    column: 'status',
    values: ['approved', 'missing'],
  },
  {
    table: 'notification_rules',
    key: { key: 'lesson_reminder' },
    column: 'enabled',
    values: [true, false],
  },
  { table: 'saved_replies', key: REPLY, column: 'body', values: ['a', 'b'] },
  {
    table: 'saved_replies',
    key: REPLY,
    column: 'attachment_path',
    values: ['saved/a.pdf', 'minio:saved/a.pdf'],
  },
  { table: 'wa_numbers', key: NUMBER, column: 'phone_number_id', values: ['1', '2'] },
  { table: 'wa_numbers', key: NUMBER, column: 'meta_app_id', values: ['a', 'b'] },
  { table: 'wa_numbers', key: NUMBER, column: 'evolution_mode', values: ['a', 'b'] },
  { table: 'wa_numbers', key: NUMBER, column: 'evolution_auto_sends', values: [true, false] },
  {
    table: 'wa_numbers',
    key: NUMBER,
    column: 'evolution_config',
    values: [{ sending: 1 }, { sending: 2 }],
  },
  { table: 'wa_meta_apps', key: { id: 'm1' }, column: 'api_version', values: ['v1.0', 'v2.0'] },
  { table: 'price_lists', key: { version: 3 }, column: 'data', values: [{ a: 1 }, { a: 2 }] },
  { table: 'stripe_settings', key: { id: true }, column: 'stripe_enabled', values: [false, true] },
  { table: 'roles', key: { key: 'teacher' }, column: 'base_role', values: ['teacher', 'admin'] },
];

it.each(CASES)('sees $table $key change its $column', async ({ table, key, column, values }) => {
  const [before, now] = values.map((value) => ({ [table]: [{ ...key, [column]: value }] }));
  const lines = await linesOf(before ?? {}, now ?? {});
  expect(lines).toEqual([`changed ${[table, ...Object.values(key), column].join('/')}`]);
});

it('sees a right that a role lost', async () => {
  const lost = [{ role_id: 'sales', permission: 'chats.read' }];
  expect(await linesOf({ role_permissions: lost }, { role_permissions: [] })).toEqual([
    'gone role_permissions/sales/chats.read/permission',
  ]);
});

it.each([
  ['integration_secrets_status', { key: 'WA_ACCESS_TOKEN' }],
  ['wa_number_secret_status', { number_id: 'n1', name: 'access_token' }],
  ['wa_meta_app_secret_status', { meta_app_id: 'm1', name: 'app_secret' }],
])('sees by its date that a secret of %s was saved again', async (place, key) => {
  const lines = await linesOf(
    { [`rpc/${place}`]: [{ ...key, updated_at: SAVED }] },
    { [`rpc/${place}`]: [{ ...key, updated_at: SAVED_AGAIN }] },
  );
  expect(lines).toEqual([`changed ${[place, ...Object.values(key), 'updated_at'].join('/')}`]);
});

it('leaves out what changes by itself', async () => {
  const lines = await linesOf(
    {
      wa_numbers: [{ ...NUMBER, health: { ok: true }, evolution_state: 'open' }],
      message_templates: [{ ...TEMPLATE, last_error: null }],
      expense_categories: [{ key: 'rent', label_ar: 'a' }],
    },
    {
      wa_numbers: [{ ...NUMBER, health: { ok: false }, evolution_state: 'close' }],
      message_templates: [{ ...TEMPLATE, last_error: 'x' }],
      expense_categories: [{ key: 'rent', label_ar: 'b' }],
    },
  );
  expect(lines).toEqual([expect.stringMatching(/^same: \d+ checked$/)]);
});
