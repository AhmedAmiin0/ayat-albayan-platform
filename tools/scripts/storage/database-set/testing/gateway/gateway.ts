// Starts the gateway's own entrypoint with a stand-in for the program and gives back what the
// program would have read.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
import { listenerSchema } from './gateway.schemas.ts';
import type { GatewayRun } from './gateway.types.ts';
import { SET_FOLDER } from '../set.ts';

export const KEYS = { ANON_KEY: 'public.old_key-1', SERVICE_ROLE_KEY: 'service.old_key-2' };

const GATEWAY = join(SET_FOLDER, 'gateway');

export function runGateway(env: Readonly<Record<string, string>> = {}): GatewayRun {
  const folder = mkdtempSync(join(tmpdir(), 'set-gateway-'));
  const at = (name: string): string => join(folder, name);
  writeFileSync(at('envoy'), '#!/bin/sh\necho "$*" > "$TRIAL/called"\n', { mode: 0o755 });
  const { status, stdout, stderr } = spawnSync('/bin/sh', [join(GATEWAY, 'docker-entrypoint.sh')], {
    env: {
      PATH: `${folder}:${process.env.PATH ?? ''}`,
      TRIAL: folder,
      GATEWAY_FOLDER: GATEWAY,
      GATEWAY_RULES: at('lds.yaml'),
      ...KEYS,
      ...env,
    },
    encoding: 'utf8',
  });
  const text = readFileSync(at('lds.yaml'), 'utf8');
  const { resources } = listenerSchema.parse(parse(text));
  const rules = resources[0].filter_chains[0].filters[0].typed_config;
  return {
    status,
    log: `${stdout}${stderr}`,
    called: readFileSync(at('called'), 'utf8').trim(),
    text,
    rules,
  };
}
