import { describe, expect, it } from 'vitest';
import {
  teacherTabSearch,
  teacherTabSearchOf,
} from '@/features/people/teachers/detail/TeacherDetailPage';

describe('teacher file ?tab= (docs/66 §1, UX-R2-74)', () => {
  it('reads a known tab and drops anything else to the default', () => {
    expect(teacherTabSearch.parse({ tab: 'timeoff' })).toEqual({ tab: 'timeoff' });
    expect(teacherTabSearch.parse({ tab: 'rates' })).toEqual({ tab: undefined });
    expect(teacherTabSearch.parse({})).toEqual({ tab: undefined });
  });

  it('the availability tab leaves ?tab= out', () => {
    expect(teacherTabSearchOf('availability')).toEqual({ tab: undefined });
    expect(teacherTabSearchOf('data')).toEqual({ tab: 'data' });
  });
});
