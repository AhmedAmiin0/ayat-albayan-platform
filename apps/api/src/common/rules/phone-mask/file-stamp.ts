import { isCalendarDay, isFileDay, isTime } from './calendar-day';

// The names phones and WhatsApp give a photo, a recording or a screenshot by themselves: its day,
// then its time.

const FILE_STAMP =
  /^(?<day>\d{8})(?:-WA\d{4}|[_-](?<time>\d{6})(?:\d{3})?(?:(?:[_-]|\s?\()\d{1,2})?)$/u;
const DAY_AND_TIME =
  /^(?<day>\d{4}([./-])\d{1,2}\2\d{1,2})[\s_-](?<time>\d{6}|\d{2}-\d{2}-\d{2}(?:-\d{3})?)$/u;
/** «14.05.22 (1)», the second copy of a photo, and «10.30.45_1a2b3c4d», one saved on a computer. */
const TIMED_COPY = /^(?<h>\d{2})\.(?<m>\d{2})\.(?<s>\d{2})(?: \(\d{1,2}|_(?=\d*[a-f])[\da-f]{8})$/u;

/** «20261216_103045», «20261216_103045(1)» and «20261216-WA0012». */
const isStamp = (text: string): boolean => {
  const { day = '', time = '000000' } = FILE_STAMP.exec(text)?.groups ?? {};
  return isFileDay(day) && isTime(time);
};
/** «2026-12-16 103045» and «2026-12-16-10-30-45-123». */
const isDayAndTime = (text: string): boolean => {
  const { day = '', time = '' } = DAY_AND_TIME.exec(text)?.groups ?? {};
  return isCalendarDay(day) && isTime(time.replace(/-/gu, '').slice(0, 6));
};
const isTimedCopy = (text: string): boolean => {
  const { h = '', m = '', s = '' } = TIMED_COPY.exec(text)?.groups ?? {};
  return isTime(`${h}${m}${s}`);
};

export const isFileStamp = (text: string): boolean =>
  [isStamp, isDayAndTime, isTimedCopy].some((shape) => shape(text));

const NAME_BEFORE = /[A-Za-z][_-]$/u;
const ENDING_BEHIND = /^\.[A-Za-z][A-Za-z\d]{2,3}(?![A-Za-z\d])/u;

/** «Recording_20261216.m4a»: a day in one piece is spared only inside such a name. */
export const isNamedDay = (before: string, run: string, behind: string): boolean =>
  isFileDay(run) && NAME_BEFORE.test(before) && ENDING_BEHIND.test(behind);
