import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';

import { androidText, shareVoiceResources } from '../app.plugin';

const files = shareVoiceResources();
const STRINGS = [
  'media_projection_notification_title',
  'media_projection_notification_text',
  'ongoing_notification_channel_name',
];

test('Arabic is the default text of the share notification, from the shared bundle', () => {
  const xml = files['values/share_voice.xml'] ?? '';
  const notice = ar.classroom.phoneShare.notification;
  for (const name of STRINGS) expect(xml).toContain(`<string name="${name}">`);
  expect(xml).toContain(`>${notice.title}<`);
  expect(xml).toContain(`>${notice.channel}<`);
  expect(xml).toContain(notice.text.slice(0, 20));
});

test('an English phone gets the English text of the shared bundle', () => {
  const xml = files['values-en/share_voice.xml'] ?? '';
  const notice = en.classroom.phoneShare.notification;
  for (const name of STRINGS) expect(xml).toContain(`<string name="${name}">`);
  expect(xml).toContain(`>${notice.title}<`);
  expect(xml).toContain(`>${notice.channel}<`);
});

test('the notification has a white small icon under the name the library looks up', () => {
  const icon = files['drawable/ic_notification.xml'] ?? '';
  expect(icon).toContain('<vector');
  expect(icon).toContain('android:fillColor="@android:color/white"');
});

test('the files are the same on every run', () => {
  expect(shareVoiceResources()).toEqual(files);
});

test('text is escaped for an Android string resource', () => {
  expect(androidText(`@ It's "on" & <live> @`)).toBe(
    String.raw`\@ It\'s \"on\" &amp; &lt;live&gt; @`,
  );
});
