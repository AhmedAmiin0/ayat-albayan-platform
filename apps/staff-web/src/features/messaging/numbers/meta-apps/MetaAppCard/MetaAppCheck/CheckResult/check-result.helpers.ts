import type { MetaAppCheck, MetaAppNumberStatus, MetaTokenInfo } from '@ab/shared';
import { dateText } from '@ab/time';
import { locale, t } from '@ab/web-kit';
import type { CheckChip, NumberLine, TokenLines } from './CheckResult.types';

const c = t.metaApps.check;
const DAY = { dateStyle: 'medium' } as const;

const OK: CheckChip = { tone: 'ok', glyph: 'fill', label: c.valid };
const BAD: CheckChip = { tone: 'bad', glyph: 'struck', label: c.invalid };
const UP: CheckChip = { tone: 'ok', glyph: 'fill', label: c.numberOk };
const DOWN: CheckChip = { tone: 'bad', glyph: 'struck', label: c.numberDown };

/** Graph's 0 arrives as null: the token never expires. */
export function expiryText(expiresAt: string | null, tz: string): string {
  if (expiresAt === null) return c.never;
  return c.expires.replace('{date}', dateText(new Date(expiresAt), { tz, locale }, DAY));
}

export const tokenLines = (token: MetaTokenInfo, tz: string): TokenLines => ({
  type: token.type ?? '—',
  chip: token.valid ? OK : BAD,
  expiry: expiryText(token.expires_at, tz),
  scopes: token.scopes,
});

const numberLine = (status: MetaAppNumberStatus): NumberLine => ({
  id: status.id,
  label: status.label,
  chip: status.ok ? UP : DOWN,
});

export const checkLines = (result: MetaAppCheck, tz: string) => ({
  token: result.token === null ? null : tokenLines(result.token, tz),
  numbers: result.numbers.map(numberLine),
  noNumbers: result.numbers.length === 0,
});
