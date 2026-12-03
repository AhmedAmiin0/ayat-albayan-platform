import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import {
  paramFields,
  type ParamValues,
} from '@/features/messaging/inbox/composer/lib/template-params';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import {
  emptyNote,
  fillValues,
  readyTemplate,
  takesLesson,
  templateSent,
} from '@/features/messaging/inbox/composer/components/TemplateComposer/template-composer-rules';

const plain = template({ params: ['student_names'] });
const timed = template({ params: ['student_names', 'lesson_when'] });
const filled = (tpl = plain): ParamValues =>
  Object.fromEntries(paramFields(tpl).map(({ slot }) => [slot, 'x']));

describe('fillValues', () => {
  const context = {};
  const carried = filled();

  it('lays the carried draft over the first template only', () => {
    expect(fillValues(plain, { first: plain, carried, context })).toEqual(carried);
    expect(fillValues(plain, { first: timed, carried, context })).not.toEqual(carried);
  });
});

describe('takesLesson', () => {
  it('holds for a template with a lesson time', () => {
    expect(takesLesson(timed)).toBe(true);
    expect(takesLesson(plain)).toBe(false);
    expect(takesLesson(undefined)).toBe(false);
  });
});

describe('readyTemplate', () => {
  const ready = { tpl: plain, values: filled(), withLesson: false, lessonId: '' };

  it('gives the template once every value is in', () => {
    expect(readyTemplate(ready)).toBe(plain);
  });

  it('holds back with no template, a missing value or a needed lesson', () => {
    expect(readyTemplate({ ...ready, tpl: undefined })).toBeUndefined();
    expect(readyTemplate({ ...ready, values: {} })).toBeUndefined();
    expect(readyTemplate({ ...ready, withLesson: true })).toBeUndefined();
    expect(readyTemplate({ ...ready, withLesson: true, lessonId: 'l1' })).toBe(plain);
  });
});

describe('templateSent', () => {
  const base = { phone: '+966500000001', tpl: plain, values: filled(), clientRequestId: 'r1' };

  it('adds the lesson and the reopen flag only when set', () => {
    const sent = templateSent({ ...base, lessonId: '', reopen: false });
    expect(sent).not.toHaveProperty('lessonId');
    expect(sent).not.toHaveProperty('reopen');
    expect(sent).toMatchObject({ phone: base.phone, key: plain.key, clientRequestId: 'r1' });
    const full = templateSent({ ...base, lessonId: 'l1', reopen: true });
    expect(full).toMatchObject({ lessonId: 'l1', reopen: true });
  });
});

describe('emptyNote', () => {
  it('names the allow-list for a restricted role', () => {
    expect(emptyNote(true, true)).toBe(t.inbox.composer.noAllowed);
    expect(emptyNote(true, false)).toBe(t.inbox.composer.noApproved);
    expect(emptyNote(false, true)).toBeNull();
  });
});
