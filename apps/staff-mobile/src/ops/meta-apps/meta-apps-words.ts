import { apiErrorCode } from '@ab/client-core';
import { META_APP_SECRET_NAMES, metaAppErrorSchema, type MetaAppView } from '@ab/shared';
import { t, ltr, type FilterPill, type StatusChipProps } from '@ab/mobile-kit';

type ChipWords = Pick<StatusChipProps, 'tone' | 'glyph' | 'label'>;

// Same ar.json keys as the web's Facebook settings tab.

const m = () => t.metaApps;

/** The picker's «none» value: app ids are uuids, so it never meets one. */
export const NO_APP = 'none';

const onChip = (on: boolean, label: string): ChipWords =>
  on ? { tone: 'ok', glyph: 'fill', label } : { tone: 'neutral', glyph: 'hollow', label };

export function appSubtitle(app: Pick<MetaAppView, 'app_id' | 'api_version'>): string {
  return `${ltr(app.app_id)} · ${ltr(app.api_version)}`;
}

/** Whether a write-only secret is saved; its value never comes back. */
export function secretChip(set: boolean): ChipWords {
  return onChip(set, set ? m().secrets.set : m().secrets.unset);
}

/** On or off, how many numbers read it, then whether each write-only secret is saved. */
export function appChips(app: MetaAppView): ChipWords[] {
  const state = onChip(app.enabled, app.enabled ? m().fields.enabled : m().fields.disabled);
  const linked: ChipWords = {
    tone: 'neutral',
    glyph: 'fill',
    label: m().fields.linked.replace('{count}', String(app.linked_numbers)),
  };
  const secrets = META_APP_SECRET_NAMES.map((name) => {
    const set = app[`has_${name}` as const];
    return onChip(set, `${m().secrets[name]}: ${set ? m().secrets.set : m().secrets.unset}`);
  });
  return [state, linked, ...secrets];
}

/** A known refusal (numbers still linked) in words; anything else says the delete failed. */
export function deleteErrorText(error: unknown): string {
  const known = metaAppErrorSchema.safeParse(apiErrorCode(error));
  return known.success ? m().errors[known.data] : m().errors.deleteFailed;
}

type PickerApp = Pick<MetaAppView, 'id' | 'label' | 'enabled'>;

/** A stopped app stays pickable and says it is stopped, like the web. */
const pickerLabel = (app: PickerApp): string =>
  app.enabled ? app.label : `${app.label} · ${m().fields.disabled}`;

export function pickerItems(apps: readonly PickerApp[]): FilterPill<string>[] {
  return [
    { value: NO_APP, label: m().picker.none },
    ...apps.map((app) => ({ value: app.id, label: pickerLabel(app) })),
  ];
}

export function toMetaAppId(value: string): string | null {
  return value === NO_APP ? null : value;
}

/** What a reader without numbers.manage sees in place of the picker. */
export function linkedAppName(
  apps: readonly Pick<MetaAppView, 'id' | 'label'>[],
  id: string | null,
): string {
  const name = id === null ? m().picker.none : (apps.find((a) => a.id === id)?.label ?? ltr(id));
  return `${m().picker.label}: ${name}`;
}
