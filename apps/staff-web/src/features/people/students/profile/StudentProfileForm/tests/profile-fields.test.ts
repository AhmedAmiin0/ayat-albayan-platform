import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import {
  FIELDS,
  inputProps,
  isSelect,
  selectOptions,
  statusOf,
} from '@/features/people/students/profile/StudentProfileForm/profile-fields';

describe('profile fields', () => {
  it('knows its selects', () => {
    expect(FIELDS.filter(isSelect)).toEqual(['gender', 'status', 'teacher_id', 'program']);
  });

  it('reads a status only from the status select', () => {
    expect(statusOf('status', 'active')).toBe('active');
    expect(statusOf('status', 'nope')).toBeUndefined();
    expect(statusOf('program', 'active')).toBeUndefined();
  });

  it('offers no gender and no teacher first', () => {
    const options = selectOptions([{ id: 't-1', display_name_ar: 'أ' }]);
    expect(options.gender[0]).toEqual({ value: '', label: '—' });
    expect(options.teacher_id[0]).toEqual({ value: '', label: t.students.noTeacher });
    expect(options.teacher_id[1]?.value).toBe('t-1');
  });

  it('reads the age and the link left to right, the age as a number', () => {
    expect(inputProps('age')).toEqual({ dir: 'ltr', type: 'number', inputMode: 'numeric' });
    expect(inputProps('meeting_link_override').dir).toBe('ltr');
    expect(inputProps('name')).toEqual({ dir: undefined, type: 'text', inputMode: undefined });
  });
});
