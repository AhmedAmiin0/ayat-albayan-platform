import { expect, test } from '../../support/core/fixtures';
import {
  closedByAndroid,
  flows,
  key,
  launch,
  leaveEvidence,
  linkScene,
  opened,
  openedOnce,
  openLink,
  phoneTime,
  processOf,
  saveLogs,
  settle,
  shareText,
  startedByIcon,
  stop,
} from '../../support/device';
import type { DeviceApp, LinkScene, Step } from '../../support/device/device.types';

// A link pressed after Android ended the app in the background, its task still among the recent
// apps (docs/38 «Review corrections» 2 and 3, docs/72 Part 6), and the ways a link opens today.

const APP: DeviceApp = process.env.DEVICE_APP === 'staff' ? 'staff' : 'family';
let scene: LinkScene;
let since = '';

const run = (steps: readonly Step[]): void => expect(flows(steps)).toEqual([]);

/** Asserted, never assumed: no process, and the task still holds its activity record. */
function closeByAndroid(): void {
  const { process: pid, kept } = closedByAndroid(APP);
  console.log(`LINK closed by Android | pid «${pid}» | ${kept ?? 'no task'}`);
  expect(pid).toBe('');
  expect(kept).not.toBeNull();
}

const press = (url: string) => (): void => openLink(APP, url);
const home = (absent: string): Step => opened(scene, { url: '', text: scene.home }, absent);

test.describe('a pressed link and the recent apps', () => {
  test.skip(!process.env.DEVICE_APP, 'android-device.yml only (DEVICE_APP)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
    test.setTimeout(12 * 60_000);
    since = phoneTime();
  });

  // Once per worker: a failed case starts a new one, which signs in afresh.
  test.beforeAll(async ({ request }) => {
    test.setTimeout(12 * 60_000);
    scene = await linkScene(APP, request);
    run(scene.signIn);
  });

  test.afterEach(() => {
    const name = test.info().title.split(':')[0] ?? 'case';
    leaveEvidence(APP, `${APP}-${name}`, since);
    saveLogs(`${APP}-${name}`);
  });

  test('a: opened by its icon, closed by Android, then a link: that link opens', () => {
    run(startedByIcon(scene));
    closeByAndroid();
    run([press(scene.link.url), ...openedOnce(scene)]);
  });

  test('b: opened by a link, closed by Android, then another link: the second opens', () => {
    const { earlier, link } = scene;
    run([() => stop(APP), press(earlier.url), opened(scene, earlier, link.text)]);
    closeByAndroid();
    run([press(link.url), ...openedOnce(scene)]);
  });

  test('c: opened by a link, closed by Android, then the icon: home, not the link', () => {
    run([() => stop(APP), press(scene.link.url), ...openedOnce(scene)]);
    closeByAndroid();
    run([() => launch(APP), () => settle(20), home(scene.link.text)]);
  });

  test('d1: a cold start by a link opens it once', () => {
    run([() => stop(APP), press(scene.link.url), ...openedOnce(scene)]);
  });

  test('d2: a link with the app in front opens once', () => {
    run([...startedByIcon(scene), press(scene.link.url), ...openedOnce(scene)]);
  });

  test('d3: a link with the app in the background, its process alive, opens once', () => {
    run([...startedByIcon(scene), () => key('KEYCODE_HOME'), () => settle(4)]);
    expect(processOf(APP)).not.toBe('');
    run([press(scene.link.url), ...openedOnce(scene)]);
  });

  test('e: a text shared after Android closed the staff app opens the share screen', () => {
    test.skip(APP !== 'staff', 'the family app takes no shares');
    run(startedByIcon(scene));
    closeByAndroid();
    const share = { url: '', text: 'مشاركة إلى…' };
    run([() => shareText(APP, 'text'), opened(scene, share, scene.link.text)]);
  });

  // Last: it leaves the app in English.
  test('f: a language change reloads the script without opening the start link again', () => {
    test.skip(APP !== 'family', 'the same plugin in both apps; the switch is one tap here');
    run([() => stop(APP), press(scene.link.url), ...openedOnce(scene), home(scene.link.text)]);
    run([['link/english', {}], () => settle(20)]);
    run([opened({ ...scene, home: 'Home' }, { url: '', text: 'Home' }, 'Join now')]);
  });
});
