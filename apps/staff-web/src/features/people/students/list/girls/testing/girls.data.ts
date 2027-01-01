import { studentListItemFixture } from '@ab/shared/testing';

export const LONG = 'لطيفة بنت عبد الرحمن بن عبد العزيز آل عبد اللطيف';
export const LONG_MAN = 'عبد الرحمن بن عبد العزيز بن محمد آل عبد اللطيف';

/** A girl a man teaches now, with five lessons left in her package. */
export const GIRL = studentListItemFixture({
  id: 's1',
  name: 'سهيلة',
  teacher_name: 'أ. عمر',
  man_name: 'أ. عمر',
  package_remaining: 5,
});
/** The same without a package. */
export const JOUD = { ...GIRL, id: 's2', name: 'جود', code: 'AB-0184', package_remaining: null };
