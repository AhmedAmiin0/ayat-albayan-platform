import type { HrSwitches } from '@ab/settings';
import { leaveLessonsOn } from './leave-lessons-on';

const OFF: HrSwitches = {
  hr_enabled: false,
  hr_leave_lessons_enabled: false,
  hr_staff_file_enabled: false,
  hr_leave_requests_enabled: false,
  hr_adjustments_enabled: false,
  hr_pay_run_enabled: false,
};
const ON: HrSwitches = { ...OFF, hr_leave_lessons_enabled: true };
const everything = () => true;
const nothing = () => false;

test('shown only while the part is on, to somebody who decides lessons', () => {
  expect(leaveLessonsOn(ON, everything)).toBe(true);
  expect(leaveLessonsOn(OFF, everything)).toBe(false);
  expect(leaveLessonsOn(ON, nothing)).toBe(false);
});
