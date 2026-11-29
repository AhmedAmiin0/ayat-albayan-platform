import { settingDef, VALUE_CONFIRM, type SettingKey } from '@ab/settings';
import { t } from '@ab/web-kit';

const tags = t.settingsValues.tags;

const confirmOf = (key: SettingKey | undefined) => (key ? VALUE_CONFIRM[key] : undefined);

const publicKey = (key: SettingKey | undefined): boolean =>
  key ? settingDef(key).public === true : false;

type TagRule = (key: SettingKey | undefined, isPublic: boolean | undefined) => boolean;

const TAG_RULES: readonly (readonly [string, TagRule])[] = [
  [tags.public, (key, isPublic) => isPublic ?? publicKey(key)],
  [tags.confirm, (key) => confirmOf(key) === 'plain'],
  [tags.deletes, (key) => confirmOf(key) === 'typed'],
];

/** A row's registry tags in shown order: public (or as told), asks first, deletes data. */
export const tagLabels = (key: SettingKey | undefined, isPublic?: boolean): string[] =>
  TAG_RULES.filter(([, on]) => on(key, isPublic)).map(([label]) => label);
