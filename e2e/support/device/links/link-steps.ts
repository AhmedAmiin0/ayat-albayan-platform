import type { DeviceApp, LinkScene, ScreenLink, Step } from '../device.types';
import { dumpUi, key, launch, PACKAGE, save, settle, shell, shot, stop } from '../phone';
import { startLines } from '../phone/kept-activity';

// Steps of the pressed-link cases, for flows(). Each waits for what it names.

/** The link's screen is in front, and the text of another screen is not. */
export const opened = (scene: LinkScene, link: ScreenLink, absent: string): Step => [
  'link/seen',
  { APP: PACKAGE[scene.app], SEEN: link.text, ABSENT: absent, SHOT: 'link-opened' },
];

/** The link's screen, and one step back leaves it: a second copy beneath would still show. */
export const openedOnce = (scene: LinkScene): Step[] => [
  opened(scene, scene.link, scene.earlier.text),
  () => settle(5),
  () => key('KEYCODE_BACK'),
  ['link/gone', { APP: PACKAGE[scene.app], ABSENT: scene.link.text, SHOT: 'link-left' }],
];

/** A fresh start by the icon, on the app's home. */
export const startedByIcon = (scene: LinkScene): Step[] => [
  () => stop(scene.app),
  () => launch(scene.app),
  opened(scene, { url: '', text: scene.home }, scene.link.text),
];

/** A text shared from another app, as Android's share sheet hands it over. */
export const shareText = (app: DeviceApp, text: string): void =>
  void shell(
    `am start -a android.intent.action.SEND -t text/plain ` +
      `--es android.intent.extra.TEXT '${text}' -n ${PACKAGE[app]}/.MainActivity`,
  );

// Chosen on the phone: the whole log of a minute is too long to read back.
const TAGS = [
  ...['ActivityTaskManager:I', 'ActivityManager:I', 'dev.expo.updates:V', 'ReactNativeJS:W'],
  ...['wm_create_activity:I', 'wm_restart_activity:I', 'wm_new_intent:I', 'wm_on_create_called:I'],
  ...['wm_on_resume_called:I', 'am_kill:I', 'am_proc_start:I', 'am_proc_died:I', 'am_crash:I'],
  ...['AndroidRuntime:E', 'libc:F', 'DEBUG:F', "'*:S'"],
].join(' ');

export const phoneTime = (): string => shell("date '+%m-%d %H:%M:%S.000'").trim();

/** What is on the screen at the end of a case, and how Android and the app got there. */
export function leaveEvidence(app: DeviceApp, name: string, since: string): void {
  shot(`${name}-end`);
  dumpUi(`${name}-end`);
  const log = shell(`logcat -d -b main,system,crash,events -v time -T '${since}' ${TAGS}`);
  const lines = startLines(log, PACKAGE[app]);
  save(`${name}.start.txt`, lines.join('\n'));
  console.log(lines.map((line) => `LINK ${name} | ${line.slice(0, 300)}`).join('\n'));
}
