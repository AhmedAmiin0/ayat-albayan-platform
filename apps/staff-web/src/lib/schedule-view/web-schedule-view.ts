import {
  createScheduleView,
  type SavedScheduleView,
  type ScheduleViewStore,
} from '@ab/client-core';
import { webScheduleStorage } from './schedule-storage.web.adapter';

/**
 * A screen's saved schedule view in this browser (`name`, e.g. `ab.schedule.admin`). A browser
 * that never chose starts on `first`, the screen's landing before the switch existed.
 */
export function webScheduleView(
  name: string,
  first: Partial<SavedScheduleView> = {},
): ScheduleViewStore {
  const fresh = webScheduleStorage.getItem(name) === null;
  const store = createScheduleView(webScheduleStorage, name);
  store.setState(fresh ? first : {});
  return store;
}
