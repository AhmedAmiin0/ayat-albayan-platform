import { describe, expect, it } from 'vitest';
import type { Program } from '@ab/catalog';
import { STUB_ASSETS } from '@/modules/reporting/report-pdf/report-pdf.fakes';
import { content, familyModel } from './family.fakes';
import { familyHtml } from './family-template';

const bare = (program: Program, over: Parameters<typeof familyModel>[0] = {}) =>
  familyHtml(
    familyModel({
      program,
      content: content({}),
      overall: null,
      homework: null,
      notes: null,
      nextPlan: null,
      nextLessonAt: null,
      progress: null,
      ...over,
    }),
    STUB_ASSETS,
  );

const SECTION_TITLES = ['ما أنجزه اليوم', 'التقدير العام', 'الواجب', 'ملاحظة المعلم', 'الحلقة القادمة'];

describe('familyHtml — empty items are left out', () => {
  it.each(['quran', 'arabic', 'islamic_studies'] as const)(
    '%s with only attendance: no section, no label and no dash placeholder',
    (program) => {
      const page = bare(program);
      for (const title of SECTION_TITLES) expect(page).not.toContain(title);
      expect(page).not.toContain('class="pill"');
      expect(page.split('<footer')[0]).not.toContain('—');
      expect(page).toContain('<span class="chip tone-ok">');
    },
  );

  it('Quran: a part without a grade has no pill; a track note is its own line', () => {
    const page = bare('quran', {
      content: content({
        segments: [{ kind: 'new', surah: 67, from: 1, to: 30 }],
        notes: { new: 'من الآية ١٦ إلى ٢٢' },
      }),
    });
    expect(page).toContain('<span class="v">سورة الملك 1–30</span></div></div>');
    expect(page).toContain('الحفظ الجديد: من الآية ١٦ إلى ٢٢');
    expect(page).not.toContain('class="pill"');
  });

  it('Quran: a track note alone still shows the block; a blank one does not', () => {
    expect(bare('quran', { content: content({ notes: { recited: 'ممتاز' } }) })).toContain('التسميع: ممتاز');
    expect(bare('quran', { content: content({ notes: { recited: '  ' } }) })).not.toContain('ما أنجزه');
  });

  it('Arabic: only the graded skills and the topic that exist', () => {
    const page = bare('arabic', { content: content({ arabic: { skills: { writing: 'good' } } }) });
    expect(page).toContain('<span class="k">الكتابة</span></div><span class="pill">جيد</span>');
    for (const gone of ['القراءة', 'الاستماع', 'القواعد', 'موضوع الدرس']) expect(page).not.toContain(gone);
  });

  it('Islamic studies: the area alone, or the topic alone, or one rate', () => {
    const area = bare('islamic_studies', { content: content({ islamic: { domain: 'fiqh' } }) });
    expect(area).toContain('الفقه');
    expect(area).not.toContain('الاستيعاب');
    const topic = bare('islamic_studies', { content: content({ islamic: { topic: 'الوضوء' } }) });
    expect(topic).toContain('موضوع الدرس: الوضوء');
    const rate = bare('islamic_studies', { content: content({ islamic: { rates: { participation: 'good' } } }) });
    expect(rate).toContain('<span class="pill">جيد</span>');
    expect(rate).not.toContain('الاستيعاب');
  });
});
