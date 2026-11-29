// mobile.yml job release: the built APK is attached to the GitHub release it creates, because
// the run's artifact expires after 30 days (the releases mobile-v0.8.0-b245 and -b249 had no file).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const read = (f) => readFileSync(fileURLToPath(new URL(`../../../${f}`, import.meta.url)), 'utf8');
const mobile = parse(read('.github/workflows/mobile.yml'));
const { steps } = mobile.jobs.release;
const named = (name) => steps.find((s) => s.name === name);
const index = (name) => steps.indexOf(named(name));

test('the build job exposes the artifact name the release downloads', () => {
  assert.equal(mobile.jobs.build.outputs.artifact_name, '${{ steps.runner.outputs.artifact }}');
});

test('the APK tag step has an id, so its tag output can be read', () => {
  assert.equal(named('Tag the APK').id, 'tag_apk');
});

test('the APK is downloaded and uploaded only after the tag step, and only when a tag was made', () => {
  assert.ok(index('Download the built APK') > index('Tag the APK'));
  assert.ok(index('Attach the APK to its release') > index('Download the built APK'));
  const download = named('Download the built APK');
  assert.equal(download.uses, 'actions/download-artifact@v4');
  assert.match(download.if, /steps\.tag_apk\.outputs\.tag != ''/);
  assert.match(download.if, /needs\.build\.outputs\.artifact_name != ''/);
  assert.equal(download.with.name, '${{ needs.build.outputs.artifact_name }}');
});

test('gh release upload takes the tag from the tag step and replaces a file of the same name', () => {
  const upload = named('Attach the APK to its release');
  assert.equal(upload.if, "${{ steps.apk_file.outcome == 'success' }}");
  assert.equal(upload.env.TAG, '${{ steps.tag_apk.outputs.tag }}');
  assert.match(upload.run, /gh release upload "\$TAG" "\$APK_DIR"\/\*\.apk --clobber/);
});

test('a failed download or upload does not skip the tag steps after it', () => {
  assert.equal(named('Download the built APK')['continue-on-error'], true);
  assert.equal(named('Attach the APK to its release')['continue-on-error'], true);
  assert.ok(index('Tag the OTA') > index('Attach the APK to its release'));
});

test('the release job keeps its least privilege: contents write only, soft failure', () => {
  assert.deepEqual(mobile.jobs.release.permissions, { contents: 'write' });
  assert.equal(mobile.jobs.release['continue-on-error'], true);
});
