// A dependency that was REMOVED is no native change for an OTA: the installed binary still has
// the module and the new JavaScript no longer imports it. native-changes.mjs prints these lines.
// Not exempt: a module that only moved to devDependencies (still bundled), and any removal in an
// app whose runtime version is its fingerprint (the removal changes the runtime, so the update
// would be published to a runtime no installed build has).
import { z } from 'zod';

const Versions = z.record(z.string(), z.string()).default({});
// zod passes its context as the 2nd argument; JSON.parse ignores a reviver that is no function.
const PackageText = z
  .string()
  .min(1)
  .catch('{}')
  .transform(JSON.parse)
  .pipe(z.looseObject({ dependencies: Versions, devDependencies: Versions }));
const packageOf = (text) => PackageText.parse(text);

const Runtime = z.looseObject({ policy: z.string().optional() }).optional();
const AppText = z
  .string()
  .min(1)
  .catch('{}')
  .transform(JSON.parse)
  .pipe(z.looseObject({ expo: z.looseObject({ runtimeVersion: Runtime }).optional() }));
const followsFingerprint = (appJson) =>
  AppText.parse(appJson).expo?.runtimeVersion?.policy === 'fingerprint';

/** Dependencies the package.json dropped for good, in an app an OTA can still reach. */
export function removedDependencies(before, after) {
  if (followsFingerprint(after.appJson)) return [];
  const now = packageOf(after.pkg);
  const kept = { ...now.devDependencies, ...now.dependencies };
  const was = Object.keys(packageOf(before.pkg).dependencies);
  return was.filter((name) => kept[name] === undefined);
}

/** One information line per dropped dependency. */
export const removedInfo = (before, after) =>
  removedDependencies(before, after).map(
    (name) =>
      `info: dependency ${name} was removed; the binary keeps it, so an OTA is still enough`,
  );
