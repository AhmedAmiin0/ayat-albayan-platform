import { systemPermissionsOf } from '@ab/catalog';
import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import {
  CrmInboxAccess,
  teacherName,
  teacherPreview,
} from '@/modules/messaging/numbers/crm/inbox/access';
import type { CrmInboxRepo } from '@/modules/messaging/numbers/crm/inbox/store';

const ID = 'c0000000-0000-4000-8000-000000000001';
const PHONE = '+966501234567';
const userOf = (role: AuthUser['role']): AuthUser => ({
  id: 'u1',
  email: null,
  role,
  permissions: role ? systemPermissionsOf(role) : [],
});
const seers = vi.fn(async (): Promise<Set<string>> => new Set());
const access = (secret: string | null = 'crm-inbox-test-secret-0123456789') =>
  new CrmInboxAccess({ seers } as unknown as CrmInboxRepo, new ThreadRefs(secret));

const code = (run: () => unknown) => {
  try {
    run();
  } catch (e) {
    return e instanceof HttpException ? e.getStatus() : e;
  }
  return 'passed';
};

describe('CrmInboxAccess', () => {
  it('admin, sales and teacher reach the inbox; an assistant or a guardian is 403', () => {
    for (const role of ['admin', 'sales', 'teacher'] as const)
      expect(access().viewer(userOf(role)).role).toBe(role);
    for (const role of ['assistant', 'guardian', null] as const)
      expect(code(() => access().viewer(userOf(role)))).toBe(403);
  });

  it('a preview takes the system keys of that role, and needs inbox.preview_as', () => {
    const v = access().viewer(userOf('admin'), 'sales');
    expect(v).toMatchObject({ role: 'sales', preview: 'sales', masked: false });
    expect(v.keys).toEqual(systemPermissionsOf('sales'));
    expect(code(() => access().viewer(userOf('sales'), 'teacher'))).toBe(403);
  });

  it('a preview as teacher is masked as a teacher is', () => {
    expect(access().viewer(userOf('admin'), 'teacher').masked).toBe(true);
  });

  it('a teacher who may preview stays masked, whatever she asks for', () => {
    const keys = [...systemPermissionsOf('teacher'), 'inbox.preview_as' as const];
    const teacher = { ...userOf('teacher'), permissions: keys };
    for (const as of ['sales', 'teacher', undefined] as const)
      expect(access().viewer(teacher, as).masked).toBe(true);
    for (const as of ['sales', undefined] as const)
      expect(access().viewer(userOf('admin'), as).masked).toBe(false);
  });

  it('a chat the viewer cannot see is 404 conversation_not_found', async () => {
    const v = access().viewer(userOf('sales'));
    await expect(access().assertSees(v, ID)).rejects.toMatchObject({ status: 404 });
    seers.mockResolvedValueOnce(new Set(['u1']));
    await expect(access().assertSees(v, ID)).resolves.toBeUndefined();
    expect(seers).toHaveBeenLastCalledWith({ id: ID, profiles: ['u1'], asRole: null });
  });

  it("a teacher's row carries the chat's ref, never its phone or a name that is one", () => {
    const row = {
      conversation_id: ID,
      thread: PHONE,
      channel: 'whatsapp' as const,
      status: 'open' as const,
      assignee: null,
      snoozed_until: null,
      last_message_at: '2026-12-18T08:00:00.000Z',
      my_unread: 0,
      display_name: '+966 50 123 4567',
      last_preview: 'رقمي الجديد +966 50 123 4567 للتواصل',
    };
    const out = access().row(access().viewer(userOf('teacher')), row);
    expect(out.thread).toMatch(/^t_/);
    expect(out.display_name).toBeNull();
    expect(out.last_preview).toBe('رقمي الجديد ••• للتواصل');
    expect(JSON.stringify(out)).not.toContain('501234567');
    expect(access().row(access().viewer(userOf('admin')), row)).toEqual(row);
    expect(code(() => access(null).row(access(null).viewer(userOf('teacher')), row))).toBe(503);
  });

  it("a teacher's preview keeps its words and a file's empty preview stays null", () => {
    const row = {
      conversation_id: ID,
      thread: PHONE,
      channel: 'whatsapp' as const,
      status: 'open' as const,
      assignee: null,
      snoozed_until: null,
      last_message_at: '2026-12-18T08:00:00.000Z',
      my_unread: 0,
      display_name: 'أم ياسمين',
      last_preview: 'الحلقة الساعة 5',
    };
    const teacher = access().viewer(userOf('teacher'));
    expect(access().row(teacher, row).last_preview).toBe('الحلقة الساعة 5');
    expect(access().row(teacher, { ...row, last_preview: null }).last_preview).toBeNull();
  });

  it("a teacher's preview masks a phone in any digits, the words and short numbers stay", () => {
    expect(teacherPreview('اتصل على ٠٥٠١٢٣٤٥٦٧ مساءً')).toBe('اتصل على ••• مساءً');
    expect(teacherPreview('الحلقة 5 والصفحة 120')).toBe('الحلقة 5 والصفحة 120');
    expect(teacherPreview(null)).toBeNull();
  });

  it('a real name stays for a teacher', () => {
    expect(teacherName('أم ياسمين')).toBe('أم ياسمين');
    expect(teacherName(null)).toBeNull();
    expect(teacherName('٠٥٠١٢٣٤٥٦٧')).toBeNull();
  });
});
