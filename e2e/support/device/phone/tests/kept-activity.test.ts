import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keptActivity, startLines } from '../kept-activity.ts';

const FAMILY = 'com.ayatalbayan.family';
const DUMP = `
  * Task{d1 #12 type=standard A=10190:${FAMILY}}
    mLastPausedActivity: ActivityRecord{a1 u0 ${FAMILY}/.MainActivity t12}
    * Hist  #0: ActivityRecord{a1 u0 ${FAMILY}/.MainActivity t12}
        state=STOPPED
`;

test('the record of a task without a process is found', () => {
  const record = `* Hist  #0: ActivityRecord{a1 u0 ${FAMILY}/.MainActivity t12}`;
  assert.equal(keptActivity(DUMP, FAMILY), record);
});

test('another app, or a task that is gone, has no record', () => {
  assert.equal(keptActivity(DUMP, 'com.ayatalbayan.admin'), null);
  assert.equal(keptActivity('  (nothing)', FAMILY), null);
});

test('what Android did for other apps is left out, the loader and crashes stay', () => {
  const at = '01-02 22:57:05.100';
  const made = `${at} I/wm_create_activity( 29): [0,1,12,${FAMILY}/.MainActivity,VIEW]`;
  const other = `${at} I/wm_create_activity( 29): [0,1,13,com.android.launcher3/.Home]`;
  const loader = `${at} I/dev.expo.updates( 93): {"message":"launched"}`;
  const crash = `${at} F/libc    ( 93): Fatal signal 11 (SIGSEGV)`;
  const log = [made, other, '', loader, crash].join('\n');
  assert.deepEqual(startLines(log, FAMILY), [made, loader, crash]);
});
