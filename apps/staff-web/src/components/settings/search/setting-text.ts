import { settingDef, type SettingKey } from '@ab/settings';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const branch = z.record(z.string(), z.unknown());

/** A dotted ar.json / en.json path of the registry ('settings.hints.uploadMaxMb') → its string. */
export function textAt(path: string): string {
  const v = path.split('.').reduce<unknown>((node, k) => branch.safeParse(node).data?.[k], t);
  return z.string().safeParse(v).data ?? path;
}

const opt = (path: string | undefined): string | undefined => (path ? textAt(path) : undefined);

/** A setting's words on /admin/settings: label, hint, and the switch of a nullable number. */
export function settingText(key: SettingKey): {
  label: string;
  hint?: string;
  toggle?: string;
  toggleHint?: string;
} {
  const def = settingDef(key);
  const words: { label: string; hint?: string; toggle?: string; toggleHint?: string } = {
    label: textAt(def.labelKey),
  };
  const hint = opt(def.hintKey);
  if (hint) words.hint = hint;
  if (def.type === 'int') {
    const toggle = opt(def.toggleLabelKey);
    const toggleHint = opt(def.toggleHintKey);
    if (toggle) words.toggle = toggle;
    if (toggleHint) words.toggleHint = toggleHint;
  }
  return words;
}
