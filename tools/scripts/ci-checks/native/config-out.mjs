// app.config.ts evaluated in a temp folder, for native-changes.mjs.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expoOf } from './native-text.mjs';

/**
 * app.config.ts evaluated as EAS evaluates it for one app (variant = its APP_VARIANT; undefined =
 * the normal app), from the same app.json on both sides, so only its own logic is compared: a
 * change that only touches a side variant (docs/30) leaves the normal app's equal. null when it
 * cannot be evaluated (the text decides then).
 */
export async function configOut(source, appJson, variant) {
  if (!source) return null;
  const dir = mkdtempSync(join(tmpdir(), 'app-config-'));
  const prior = process.env.APP_VARIANT;
  try {
    const file = join(dir, 'app.config.mts');
    writeFileSync(file, source);
    if (variant === undefined) delete process.env.APP_VARIANT;
    else process.env.APP_VARIANT = variant;
    const mod = await import(pathToFileURL(file).href);
    return JSON.stringify(mod.default({ config: expoOf(appJson) }));
  } catch {
    return null;
  } finally {
    if (prior === undefined) delete process.env.APP_VARIANT;
    else process.env.APP_VARIANT = prior;
    rmSync(dir, { recursive: true, force: true });
  }
}
