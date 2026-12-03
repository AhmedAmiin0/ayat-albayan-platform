import type { Json } from '@ab/db';
import { z } from 'zod';

/**
 * A secret key: pass / token / secret / jwt anywhere in the name, `link` or `credential` only as
 * its LAST word (action_link, recoveryLink, credential), so audit keys such as `linked` and
 * `credential_mode` survive.
 */
const SECRET_KEY = /pass|token|secret|jwt|link$|credential$/i;

const jsonObject = z.record(z.string(), z.custom<Json | undefined>());

/** The audit trail never holds a secret: any key that looks like one is dropped, at any depth. */
export function redact(value: Json): Json {
  if (Array.isArray(value)) return value.map(redact);
  const object = jsonObject.safeParse(value);
  return object.success ? redactObject(object.data) : value;
}

function redactObject(value: Record<string, Json | undefined>): Json {
  const out: Record<string, Json> = {};
  for (const [key, v] of Object.entries(value)) {
    if (v !== undefined && !SECRET_KEY.test(key)) out[key] = redact(v);
  }
  return out;
}
