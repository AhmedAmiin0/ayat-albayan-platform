import { renderTemplateBody } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import { previewParams } from './template-preview';

const names = t.inbox.composer.paramNames;
const tpl = template({
  body_ar: 'السلام عليكم *{{1}}*، موعدكم {{2}}',
  params: ['student_names', 'mystery'],
});
const shown = (values: Parameters<typeof previewParams>[1]) =>
  renderTemplateBody(tpl.body_ar, previewParams(tpl, values));

describe('previewParams: the composer preview never shows a raw {{n}} (docs/65 UX-11)', () => {
  it('an empty slot reads as its field name in brackets', () => {
    const text = shown({});
    expect(text).not.toMatch(/\{\{\d\}\}/);
    expect(text).toContain(`[${names.student_names}]`);
    expect(text).toContain(`[${t.inbox.composer.param.replace('{n}', '2')}]`);
  });

  it('a typed value shows as typed and only the empty slot keeps its name', () => {
    const text = shown({ '1': 'سهيلة', '2': '  ' });
    expect(text).toContain('*سهيلة*');
    expect(text).not.toContain(names.student_names);
    expect(text).toContain(`[${t.inbox.composer.param.replace('{n}', '2')}]`);
  });

  it('keeps the URL button suffix as sent', () => {
    const jitsi = template({ buttons: [{ type: 'url', url: 'https://meet.jit.si/{{1}}' }] });
    expect(previewParams(jitsi, { button: 'abc' }).button).toBe('abc');
  });
});
