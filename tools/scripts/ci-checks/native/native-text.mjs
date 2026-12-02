// The texts native-changes.mjs compares (app.json, package.json, eas.json at two commits), read
// through zod. An empty app.json or package.json (the file did not exist yet) reads as `{}`.
import { z } from 'zod';

const Fields = z.record(z.string(), z.unknown());
const jsonOf = (schema) => z.string().transform(JSON.parse).pipe(schema);
const textOf = (schema) => z.string().min(1).catch('{}').pipe(jsonOf(schema));

const AppText = textOf(z.looseObject({ expo: Fields.optional() }));
const PackageText = textOf(
  z.looseObject({
    dependencies: z.record(z.string(), z.string()).optional(),
    expo: z.unknown().optional(),
  }),
);
const Profile = z.looseObject({ env: z.record(z.string(), z.unknown()).optional() });
const EasText = jsonOf(z.looseObject({ build: z.record(z.string(), Profile).optional() }));

/** app.json's `expo` object ({} when absent). */
export const expoOf = (text) => AppText.parse(text).expo ?? {};

/** package.json's dependencies ({} when absent) and its `expo` (autolinking) field. */
export function packageOf(text) {
  const pkg = PackageText.parse(text);
  return { dependencies: pkg.dependencies ?? {}, expo: pkg.expo };
}

/** eas.json; throws when the text is no eas.json. */
export const easOf = (text) => EasText.parse(text);
