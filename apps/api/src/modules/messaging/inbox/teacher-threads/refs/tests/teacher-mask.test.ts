import { describe, expect, it } from 'vitest';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { maskForTeacher, NAME_MASK } from '@/modules/messaging/inbox/teacher-threads/refs';

const refs = new ThreadRefs('test-thread-ref-secret-0123456789abcdef');
const PHONE = '+966501234567';
const keys = refs.keys([PHONE]);

describe('maskForTeacher: no phone, wamid or wa.me link reaches a teacher (docs/71 Part 2)', () => {
  it('every E.164 value becomes its ref, at any depth and in arrays', () => {
    const body = { items: [{ phone_e164: PHONE, nested: { to: ['+201001234567'] } }], total: 1 };
    expect(maskForTeacher(body, keys)).toEqual({
      items: [{ phone_e164: refs.ref(PHONE), nested: { to: [refs.ref('+201001234567')] } }],
      total: 1,
    });
  });

  it('wamids and the wa.me link are null; any `wamid.` string too', () => {
    const view = {
      reply_to_wa_id: 'wamid.HBgM',
      click_to_chat: 'https://wa.me/966501234567',
      interactive_payload: { context: { id: 'wamid.ABC' } },
    };
    expect(maskForTeacher(view, keys)).toEqual({
      reply_to_wa_id: null,
      click_to_chat: null,
      interactive_payload: { context: { id: null } },
    });
  });

  it('a nullable name that is only a phone number is null; a real name stays', () => {
    const rows = [
      { display_name: '+966 50 123 4567', guardian_name: '0501234567', sender_name: 'أبرار' },
      { lead_name: '966501234567', verified_name: PHONE, contact_name: 'أم 2 ياسمين' },
    ];
    expect(maskForTeacher(rows, keys)).toEqual([
      { display_name: null, guardian_name: null, sender_name: 'أبرار' },
      { lead_name: null, verified_name: null, contact_name: 'أم 2 ياسمين' },
    ]);
  });

  it('a required name field that is only a phone number keeps a string: the mask', () => {
    const row = { name: PHONE, student_name: 'ياسمين', media_name: '966501234567' };
    expect(maskForTeacher(row, keys)).toEqual({
      name: NAME_MASK,
      student_name: 'ياسمين',
      media_name: NAME_MASK,
    });
  });

  it('a phone typed into a text, caption, quote or template value becomes the mask', () => {
    const view = {
      body: `اتصلوا على ${PHONE} مساءً`,
      last_body: '966501234567',
      caption: '+966 50 123 4567',
      reply_to: { body: 'رقمي 0501234567', sender_name: 'أبرار' },
      template_params: { 1: PHONE, 2: 'أحمد', crm: { body: ['هاتف 0501234567'] } },
      template: { header: { type: 'text', text: 'للتواصل 0501234567' }, footer: '0501234567' },
    };
    expect(maskForTeacher(view, keys)).toEqual({
      body: `اتصلوا على ${NAME_MASK} مساءً`,
      last_body: NAME_MASK,
      caption: NAME_MASK,
      reply_to: { body: `رقمي ${NAME_MASK}`, sender_name: 'أبرار' },
      template_params: { 1: NAME_MASK, 2: 'أحمد', crm: { body: [`هاتف ${NAME_MASK}`] } },
      template: { header: { type: 'text', text: `للتواصل ${NAME_MASK}` }, footer: NAME_MASK },
    });
  });

  it('id-like fields stay masked inside the payload', () => {
    const view = { interactive_payload: { from: '966501234567', id: PHONE, list_reply: 'x' } };
    expect(maskForTeacher(view, keys)).toEqual({
      interactive_payload: { from: NAME_MASK, id: refs.ref(PHONE), list_reply: 'x' },
    });
  });

  it('error_text: every run of 7+ digits (with +, spaces or dashes) becomes the mask', () => {
    const row = { error_text: 'recipient +966 50-123-4567 failed (131026), wa 966501234567.' };
    expect(maskForTeacher(row, keys)).toEqual({
      error_text: 'recipient ••• failed (131026), wa •••.',
    });
    expect(maskForTeacher({ error_text: null }, keys)).toEqual({ error_text: null });
  });

  it('a bare wa_id (digits only) is masked; ids, dates, numbers and booleans stay', () => {
    const row = {
      wa_id: '966501234567',
      id: 'a0000000-0000-4000-8000-000000000001',
      created_at: '2026-10-02T08:00:00Z',
      attempts: 3,
      session_open: true,
      code: 'AB-0101',
      body: 'صفحة 12',
      media_url: null,
    };
    expect(maskForTeacher(row, keys)).toEqual({ ...row, wa_id: NAME_MASK });
  });

  it('leaves no value matching a phone, with or without +', () => {
    const body = {
      a: PHONE,
      b: '966501234567',
      c: 'wamid.X',
      d: { display_name: '966501234567' },
      error_text: `to ${PHONE}`,
    };
    const out = JSON.stringify(maskForTeacher(body, keys));
    expect(out).not.toMatch(/\+\d{7,15}/);
    expect(out).not.toContain('966501234567');
    expect(out).not.toMatch(/wamid\./);
  });

  it('passes null, undefined and a Date through', () => {
    expect(maskForTeacher(null, keys)).toBeNull();
    expect(maskForTeacher(undefined, keys)).toBeUndefined();
    const at = new Date('2026-10-02T08:00:00Z');
    expect(maskForTeacher({ at }, keys)).toEqual({ at });
  });
});
