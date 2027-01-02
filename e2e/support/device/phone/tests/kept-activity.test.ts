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

test('only the lines about the start and its intents are kept', () => {
  const made = `I wm_create_activity: [0,1,12,${FAMILY}/.MainActivity,android.intent.action.VIEW]`;
  const other = 'I wm_create_activity: [0,1,13,com.android.launcher3/.Home]';
  const runs = 'I ReactNativeJS: Running "main"';
  assert.deepEqual(startLines([made, other, runs, 'D noise'].join('\n'), FAMILY), [made, runs]);
});
