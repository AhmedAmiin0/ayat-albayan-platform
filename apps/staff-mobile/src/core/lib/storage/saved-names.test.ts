import AsyncStorage from '@react-native-async-storage/async-storage';
import { waitFor } from '@testing-library/react-native';
import {
  adminScheduleView,
  salesScheduleView,
  teacherScheduleView,
} from '@/calendar/views/view-stores';
import { STORE_DB } from '@/inbox/thread/store/expo-port';
import { REPORT_DRAFTS_KEY } from '@/teacher/report/drafts/draft-storage';

// Another name here means that installed phones no longer find what they saved.

test.each([
  [REPORT_DRAFTS_KEY, 'ab.report-drafts'],
  [STORE_DB, 'ab-inbox.db'],
])('%s keeps its name', (name, saved) => {
  expect(name).toBe(saved);
});

test('each schedule keeps its view under its own name', async () => {
  for (const view of [adminScheduleView, salesScheduleView, teacherScheduleView])
    view.getState().setPeriod('week');
  await waitFor(async () => {
    const names = await AsyncStorage.getAllKeys();
    expect(names).toEqual(['ab.schedule.admin', 'ab.schedule.sales', 'ab.schedule.teacher']);
  });
});

test.each([
  ['ab.schedule.admin', adminScheduleView],
  ['ab.schedule.sales', salesScheduleView],
  ['ab.schedule.teacher', teacherScheduleView],
])('a phone opens %s as it was left', async (name, view) => {
  const saved = { period: 'month', dayStyle: 'compact', weekStyle: 'table' };
  await AsyncStorage.setItem(name, JSON.stringify({ state: saved, version: 1 }));
  await view.persist.rehydrate();
  expect(view.getState()).toMatchObject(saved);
});
