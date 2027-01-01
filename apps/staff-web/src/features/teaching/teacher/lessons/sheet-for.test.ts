import type { TeacherMe } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { sheetFor } from './sheet-for';

const ME: TeacherMe = {
  id: 't-1',
  display_name_ar: 'Teacher B',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: 'https://meet.example.org/x',
  meeting_mode: null,
  platform_classroom: false,
  students: [],
};

describe('sheetFor', () => {
  it('reads her zone and link, the viewer zone until she is known', () => {
    expect(sheetFor(undefined, 'Asia/Riyadh')).toEqual({ tz: 'Asia/Riyadh', fallbackLink: null });
    expect(sheetFor(ME, 'Asia/Riyadh')).toEqual({
      tz: 'Africa/Cairo',
      fallbackLink: 'https://meet.example.org/x',
    });
  });
});
