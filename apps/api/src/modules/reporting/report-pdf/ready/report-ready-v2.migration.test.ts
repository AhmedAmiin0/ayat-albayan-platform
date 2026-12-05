import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';
import { templateProblem } from '@/modules/messaging/whatsapp/template-review';

// Migration 20261204000100, read as text: no database here.
const sql = readFileSync(migrationPath('20261204000100_report_ready_v2.sql'), 'utf8')
  .split('\n')
  .filter((l) => !l.trim().startsWith('--'))
  .join('\n');

const body = /'(السلام عليكم[\s\S]*?)', null\)/.exec(sql)?.[1] ?? '';

describe('migration 20261204000100: report_ready_v2, the PDF with the page link and two buttons', () => {
  it('one utility template on the notifications line, a document header, not submitted', () => {
    expect(sql).toContain(
      "('report_ready_v2', 'report_ready_v2', 'ar', 'utility', 'notifications', 'document',",
    );
    expect(sql).toContain("'not_submitted'");
    expect(sql).toContain('on conflict do nothing;');
    expect(sql).not.toMatch(/drop |delete from|update public\./i);
  });

  it('the feedback button first, then the report page, each with its own {{1}}', () => {
    const feedback = '"text": "رأيكم يهمنا", "url": "https://app.ayatalbayan.com/feedback/{{1}}"';
    const report = '"text": "عرض التقرير", "url": "https://app.ayatalbayan.com/report/{{1}}"';
    expect(sql.indexOf(feedback)).toBeGreaterThan(0);
    expect(sql.indexOf(report)).toBeGreaterThan(sql.indexOf(feedback));
  });

  it('the body names the student, date and teacher, then the report page link, and passes review', () => {
    expect([...body.matchAll(/\{\{(\d)\}\}/g)].map((m) => m[1])).toEqual(['1', '2', '3', '4']);
    expect(body).toContain('الرابط: {{4}}');
    const params = ['student_name', 'lesson_date', 'teacher_name', 'report_link'];
    expect(sql).toContain(JSON.stringify(params).replaceAll(',', ', '));
    expect(templateProblem({ body_ar: body, params })).toBeNull();
  });
});
