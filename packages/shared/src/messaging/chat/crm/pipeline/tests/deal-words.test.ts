import { describe, expect, it } from 'vitest';
import ar from '../../../../../../i18n/ar.json' with { type: 'json' };
import en from '../../../../../../i18n/en.json' with { type: 'json' };
import { PIPELINES_ERRORS } from '../pipelines.schemas';

describe('the custom pipeline words', () => {
  it.each([
    ['ar', ar],
    ['en', en],
  ])('%s words every error, the source, the deals and the stages page', (_lang, words) => {
    const p = words.crm.pipeline;
    for (const code of PIPELINES_ERRORS) expect(p.errors[code]).toBeTruthy();
    const named = [p.source.leadStatus, p.source.custom, p.deals.new, p.deals.add, p.deals.block];
    const more = [p.deals.open, p.stagesPage.title, p.stagesPage.up, p.stagesPage.down];
    for (const word of [...named, ...more]) expect(word).toBeTruthy();
  });

  it('says the exact Arabic of the brief', () => {
    const p = ar.crm.pipeline;
    expect(p.errors.pipeline_missing).toBe('أنشئ أولًا مسارًا فيه مرحلة واحدة على الأقل.');
    expect(p.errors.stage_not_empty).toBe('في هذه المرحلة صفقات مفتوحة. انقلها أولًا.');
    expect(p.errors.pipeline_in_use).toBe(
      'هذا آخر مسار قيد الاستخدام. أضف مسارًا آخر أو غيّر مصدر المراحل أولًا.',
    );
    expect(p.errors.source_changed).toBe('تغيّر مصدر المراحل، فأُعيد تحميل الصفحة.');
    expect(p.errors.contacts_required).toBe('تحتاج الصفقات إلى صلاحية «عرض جهات الاتصال».');
    expect(p.errors.name_taken).toBe('هذا الاسم مستخدم. اختر اسمًا آخر.');
    expect(p.customNote).toBe('نقل الصفقة لا يغيّر حالة العميل.');
    expect(p.settingsNote).toBe('يمكن تغيير ذلك من «أقسام التواصل».');
  });
});
