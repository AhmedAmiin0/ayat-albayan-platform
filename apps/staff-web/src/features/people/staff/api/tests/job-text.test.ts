import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { jobText } from '@/features/people/staff/api/job-text';

describe('jobText', () => {
  it('the own title comes before the role; with neither there is nothing to say', () => {
    expect(jobText({ job_title: 'مشرفة', role: 'teacher' })).toBe('مشرفة');
    expect(jobText({ job_title: null, role: 'admin' })).toBe(t.activity.roles.admin);
    expect(jobText({ job_title: null, role: null })).toBe('');
  });
});
