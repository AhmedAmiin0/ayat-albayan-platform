import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'yaml';
import { z } from 'zod';
import type { GatewayRights } from '../testing/gateway/index.ts';
import { KEYS, runGateway } from '../testing/gateway/index.ts';
import { compose, envLines, setFile } from '../testing/set.ts';

const RBAC = 'envoy.filters.http.rbac';
const NEW_KEYS = {
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
  SUPABASE_SECRET_KEY: 'sb_secret_x',
  ANON_KEY_ASYMMETRIC: 'public.new_key-3',
  SERVICE_ROLE_KEY_ASYMMETRIC: 'service.new_key-4',
};
const shut = runGateway();
const open = runGateway({ SET_FILES_DOOR: 'open' });
const { rules } = open;
const [host] = rules.route_config.virtual_hosts;
const lua = setFile('gateway/keys.lua');
const openRoutes = [...(/^local OPEN = \{(.*)\}$/m.exec(lua)?.[1] ?? '').matchAll(/\["(.+?)"\]/g)]
  .map(([, name = '']) => name)
  .sort();

const waysOf = ({ rules: { route_config } }: typeof open) =>
  route_config.virtual_hosts[0].routes.map(({ match, route, direct_response }) => [
    Object.values(match).join(),
    route ? `${route.cluster} ${route.prefix_rewrite}` : direct_response?.status,
  ]);

const INSIDE = [
  ['/auth/v1/.well-known/jwks.json', 'auth /.well-known/jwks.json'],
  ['/auth/v1/', 'auth /'],
  ['/rest/v1/', 'rest /'],
  ['/rest/v1/', 'rest /'],
  ['/realtime/v1/websocket', 'realtime /socket/websocket'],
];

test('only these ways lead inside; the files stay shut, and all else is 404', () => {
  assert.deepEqual(waysOf(shut), [...INSIDE, ['/', 404]]);
  assert.deepEqual(waysOf(runGateway({ SET_FILES_DOOR: 'yes' })), waysOf(shut));
});

test('the word «open» adds the way to the files and nothing else', () => {
  assert.deepEqual(waysOf(open), [...INSIDE, ['/storage/v1/', 'storage /'], ['/', 404]]);
});

test('the public key list and the live way are one address each, not all below it', () => {
  const exact = host.routes.filter(({ match }) => 'path' in match).map(({ name }) => name);
  assert.deepEqual(exact, ['sign-in-keys', 'rows-description', 'live']);
});

test('a way is open without a key only by its name in keys.lua', () => {
  assert.deepEqual(openRoutes, ['files', 'shut', 'sign-in-keys']);
  const names = host.routes.map(({ name }) => name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(openRoutes.every((name) => names.includes(name)));
});

test('the key is looked at first, and the rights filter is off for the open ways alone', () => {
  assert.deepEqual(
    rules.http_filters.map(({ name }) => name.replace('envoy.filters.http.', '')),
    ['cors', 'lua', 'rbac', 'router'],
  );
  const [, keys] = rules.http_filters;
  assert.equal(keys?.typed_config.default_source_code?.filename, '/etc/envoy/set/keys.lua');
  const off = host.routes.filter(
    ({ typed_per_filter_config: own }) => own[RBAC] && !own[RBAC].rbac,
  );
  assert.deepEqual(off.map(({ name }) => name).sort(), openRoutes);
});

const keysOf = (found: GatewayRights | undefined): readonly string[] =>
  Object.values(found?.policies ?? {}).flatMap(({ principals }) =>
    principals.map(({ header }) => `${header.name}=${header.string_match.exact}`),
  );

test('the description of all tables opens to the service key alone', () => {
  const { rules: full } = runGateway(NEW_KEYS);
  const route = full.route_config.virtual_hosts[0].routes.find(
    ({ name }) => name === 'rows-description',
  );
  assert.deepEqual(keysOf(route?.typed_per_filter_config[RBAC]?.rbac?.rules), [
    'apikey=service.old_key-2',
    'apikey=service.new_key-4',
  ]);
  assert.deepEqual(keysOf(full.http_filters[2]?.typed_config.rules).length, 4);
});

test('the header of the limits is overwritten with the address the gateway sees', () => {
  const name = envLines(setFile('settings.env')).GOTRUE_RATE_LIMIT_HEADER;
  assert.deepEqual(
    host.request_headers_to_add.filter(({ header }) => header.key === name),
    [
      {
        header: { key: name, value: '%DOWNSTREAM_REMOTE_ADDRESS_WITHOUT_PORT%' },
        append_action: 'OVERWRITE_IF_EXISTS_OR_ADD',
      },
    ],
  );
  assert.equal(rules.use_remote_address, true);
});

test('the access log writes no query and no page the call came from', () => {
  const [{ typed_config }] = rules.access_log;
  const format = typed_config.log_format.text_format_source.inline_string;
  assert.match(format, /%PATH\(NQ:ORIG_OR_PATH\)%/);
  assert.doesNotMatch(format, /REQ\((:PATH|X-ENVOY|REFERER|AUTHORIZATION|APIKEY)|WQ/i);
});

test('no admin address: it would show every key', () => {
  assert.doesNotMatch(setFile('gateway/envoy.yaml'), /^admin:/m);
  assert.doesNotMatch(open.text, /9901/);
});

test('the gateway knows the four parts of compose.yml and no other', () => {
  const text = setFile('gateway/cds.yaml');
  const { resources } = z
    .object({ resources: z.array(z.object({ name: z.string() })) })
    .parse(parse(text));
  assert.deepEqual(
    resources.map(({ name }) => name).filter((name) => !(name in compose.services)),
    [],
  );
  assert.deepEqual(
    [...text.matchAll(/address: (\w+), port_value: (\d+)/g)].map(
      ([, name = '', port = '']) => `${name}:${port}`,
    ),
    ['auth:9999', 'rest:3000', 'realtime:4000', 'storage:5000'],
  );
});

test('the entrypoint fills every place, tells no key, and starts the program', () => {
  assert.equal(open.status, 0);
  assert.doesNotMatch(open.text, /\$\{/);
  assert.ok(Object.values(KEYS).every((key) => open.text.includes(key) && !open.log.includes(key)));
  assert.match(open.called, /^-c \S+\/envoy\.yaml/);
});
