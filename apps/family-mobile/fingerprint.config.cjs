// The native fingerprint (app.json runtimeVersion policy fingerprint, lane L06): what decides
// which builds an OTA reaches. @expo/fingerprint hashes the googleServicesFile by its path, and
// that path is EAS's file variable GOOGLE_SERVICES_JSON: somewhere on the build machine, absent or
// elsewhere on the runner that publishes the OTA. Ignoring exactly that file keeps both hashes equal.
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { z } = require('zod');

/** The Firebase file the build env gives (rule 12: parsed), or none. */
const firebase = z.string().min(1).optional().parse(process.env.GOOGLE_SERVICES_JSON);

/** Relative to this app: the form ignorePaths is matched against. */
const fromApp = (file) => path.relative(__dirname, path.resolve(__dirname, file));

/**
 * The last build's ar.json and en.json, which mobile.yml writes before an OTA; absent in a build.
 * The share-voice plugin imports both bundles, so the fingerprint hashes them whole: with today's
 * copies any new text would give the OTA a runtime that no installed app has.
 */
const builtI18n = z.string().min(1).optional().parse(process.env.BUILD_I18N_DIR);

const BUNDLE = /(?:^|\/)packages\/shared\/i18n\/((?:ar|en)\.json)$/;

/** Called per chunk, then once at the end with null: the build's copy replaces the whole file. */
const asBuilt = (source, chunk, isEndOfFile) => {
  const bundle = BUNDLE.exec(source.filePath ?? '');
  if (!bundle) return chunk;
  return isEndOfFile ? readFileSync(path.join(builtI18n, bundle[1]), 'utf8') : null;
};

module.exports = {
  ignorePaths: [firebase].filter((f) => f !== undefined).map(fromApp),
  ...(builtI18n ? { fileHookTransform: asBuilt } : {}),
};
