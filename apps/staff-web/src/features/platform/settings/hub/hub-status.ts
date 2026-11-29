import type { GoogleStatusView, IntegrationConfigItem, IntegrationGroup } from '@ab/catalog';
import { counted } from '@ab/core';
import type { Glyph, Tone } from '@ab/money';
import {
  EDITABLE_VALUE_KEYS,
  PUBLIC_SETTING_KEYS,
  SETTING_DEFAULTS,
  type AcademySettings,
} from '@ab/settings';
import { accountStyle, fill } from '@/features/platform/google-sync';
import { t } from '@ab/web-kit';
import { z } from 'zod';

// docs/26b §1.

const H = t.settingsHub;

/** One status chip: nuqta shape + word (+ tone). */
export interface HubChip {
  tone: Tone;
  glyph: Glyph;
  label: string;
}

const keyed = z.union([
  z
    .array(z.unknown())
    .transform((list) => ({ list: true, entries: Object.fromEntries(list.entries()) })),
  z.record(z.string(), z.unknown()).transform((entries) => ({ list: false, entries })),
]);

/** Same value? Objects compared key by key (the API may order an object's keys differently). */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  const ka = keyed.safeParse(a);
  const kb = keyed.safeParse(b);
  return (
    ka.success &&
    kb.success &&
    ka.data.list === kb.data.list &&
    sameEntries(ka.data.entries, kb.data.entries)
  );
}

function sameEntries(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((k) => sameValue(a[k], b[k]));
}

const PUBLIC: ReadonlySet<string> = new Set(PUBLIC_SETTING_KEYS);

export function valuesSummary(settings: AcademySettings): string {
  const modified = EDITABLE_VALUE_KEYS.filter(
    (k) => !sameValue(settings[k], SETTING_DEFAULTS[k]),
  ).length;
  const open = EDITABLE_VALUE_KEYS.filter((k) => PUBLIC.has(k)).length;
  return [
    counted(H.valuesCount, EDITABLE_VALUE_KEYS.length),
    fill(H.valuesModified, { n: modified }),
    fill(H.valuesPublic, { n: open }),
  ].join(' · ');
}

/** docs/26b §1. */
export const HUB_SERVICES = [
  'livekit',
  'expo',
  'web_push',
  'fx',
] as const satisfies readonly IntegrationGroup[];

/** Set up = every secret of the service is set (a service without a secret: every key). */
function serviceSet(items: readonly IntegrationConfigItem[], group: IntegrationGroup): boolean {
  const own = items.filter((i) => i.group === group);
  const secrets = own.filter((i) => i.secret);
  const needed = secrets.length > 0 ? secrets : own;
  return needed.length > 0 && needed.every((i) => i.set);
}

export function integrationChips(items: readonly IntegrationConfigItem[]): HubChip[] {
  const missing = HUB_SERVICES.filter((g) => !serviceSet(items, g));
  const ok = HUB_SERVICES.length - missing.length;
  const chips: HubChip[] = [];
  if (ok > 0) chips.push({ tone: 'ok', glyph: 'fill', label: counted(H.servicesOk, ok) });
  const [only] = missing;
  if (missing.length === 1 && only) {
    chips.push({
      tone: 'neutral',
      glyph: 'hollow',
      label: fill(H.serviceUnset, { name: t.integrations.groups[only] }),
    });
  } else if (missing.length > 1) {
    chips.push({
      tone: 'neutral',
      glyph: 'hollow',
      label: counted(H.servicesUnset, missing.length),
    });
  }
  return chips;
}

export function googleChips(status: GoogleStatusView): HubChip[] {
  if (!status.configured)
    return [{ tone: 'neutral', glyph: 'hollow', label: H.googleNotConfigured }];
  const account = status.connection.status;
  const chips: HubChip[] = [
    { ...accountStyle[account], label: t.googleSync.connection.status[account] },
  ];
  const sw = t.googleSync.switches;
  if (!status.settings.enabled)
    chips.push({ tone: 'neutral', glyph: 'struck', label: H.googleOff });
  else if (status.settings.mode === 'live')
    chips.push({ tone: 'ok', glyph: 'fill', label: sw.live });
  else chips.push({ tone: 'neutral', glyph: 'half', label: H.googleDryRun });
  return chips;
}
