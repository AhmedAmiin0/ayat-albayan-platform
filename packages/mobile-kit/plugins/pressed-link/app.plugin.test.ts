import { addPressedLink } from './app.plugin';

// The Expo SDK 57 template's MainActivity.kt (the parts the plugin edits).
const MAIN = `package com.example.app

import android.os.Build
import android.os.Bundle

import com.facebook.react.ReactActivity

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    setTheme(R.style.AppTheme);
    super.onCreate(null)
  }

  override fun getMainComponentName(): String = "main"
}
`;

// What the staff app's share-intent plugin leaves of onNewIntent (docs/38).
const WITH_SHARES = MAIN.replace(
  'class MainActivity : ReactActivity() {\n',
  `class MainActivity : ReactActivity() {
  override fun onNewIntent(intent: Intent) {
    abTakeShare(this, intent)
    super.onNewIntent(intent)
  }

`,
);

const out = addPressedLink(MAIN);
const trimmed = (source: string) => source.split('\n').map((l) => l.trim());

const bodyOf = (source: string, head: string, lines: number) => {
  const all = trimmed(source);
  const at = all.indexOf(head);
  return all.slice(at + 1, at + 1 + lines);
};

test('the generated MainActivity.kt (snapshot: review any change against docs/72 Part 6)', () => {
  expect(out).toMatchSnapshot();
});

test('an old link is dropped before super.onCreate, and the reload is watched after it', () => {
  expect(bodyOf(out, 'override fun onCreate(savedInstanceState: Bundle?) {', 4)).toEqual([
    'abDropOldLink(savedInstanceState)',
    'setTheme(R.style.AppTheme);',
    'super.onCreate(null)',
    'reactHost?.addBeforeDestroyListener(abBeforeReload)',
  ]);
});

test('a pressed link is kept before super, which drops it while the app still loads', () => {
  expect(bodyOf(out, 'override fun onNewIntent(intent: Intent) {', 2)).toEqual([
    'abKeepLink(intent)',
    'super.onNewIntent(intent)',
  ]);
});

test('beside the share plugin there is one onNewIntent, and the share is taken first', () => {
  const both = addPressedLink(WITH_SHARES);
  expect(both.match(/override fun onNewIntent/g)).toHaveLength(1);
  expect(bodyOf(both, 'override fun onNewIntent(intent: Intent) {', 3)).toEqual([
    'abTakeShare(this, intent)',
    'abKeepLink(intent)',
    'super.onNewIntent(intent)',
  ]);
});

test('only VIEW links are touched: a notification or the icon keeps its intent', () => {
  expect(out).toContain('intent.action == Intent.ACTION_VIEW && intent.data != null');
  expect(out).toContain('if (!abIsLink(intent)) return');
});

test('is idempotent (a second prebuild changes nothing) and keeps imports single', () => {
  expect(addPressedLink(out)).toBe(out);
  expect(addPressedLink(WITH_SHARES).match(/^import android\.content\.Intent$/gm)).toHaveLength(1);
});

test.each([
  ['no onCreate', 'package x\nclass MainActivity : ReactActivity() {\n}\n'],
  ['no class', 'package x\n'],
  [
    'another onNewIntent',
    MAIN.replace('  override fun getMain', '  fun onNewIntent() {}\n  override fun getMain'),
  ],
])('fails the build loudly when the template changed shape: %s', (_name, source) => {
  expect(() => addPressedLink(source)).toThrow(/pressed-link/);
});
