// A dependency that was REMOVED is no native change for an OTA: the installed binary still has
// the module and the new JavaScript no longer imports it. native-changes.mjs prints these lines.
import { z } from 'zod';

// zod passes its context as the 2nd argument; JSON.parse ignores a reviver that is no function.
const PackageText = z
  .string()
  .min(1)
  .catch('{}')
  .transform(JSON.parse)
  .pipe(z.looseObject({ dependencies: z.record(z.string(), z.string()).default({}) }));
const dependenciesOf = (text) => PackageText.parse(text).dependencies;

/** Dependencies the package.json dropped. */
export function removedDependencies(before, after) {
  const now = dependenciesOf(after.pkg);
  return Object.keys(dependenciesOf(before.pkg)).filter((name) => now[name] === undefined);
}

/** One information line per dropped dependency. */
export const removedInfo = (before, after) =>
  removedDependencies(before, after).map(
    (name) =>
      `info: dependency ${name} was removed; the binary keeps it, so an OTA is still enough`,
  );
