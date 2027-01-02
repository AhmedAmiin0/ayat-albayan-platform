import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { syncScope, visibleTo } from '@/modules/messaging/inbox/delta/sync-scope';

const teacher = (phones: string[]) => ({
  kind: 'teacher' as const,
  scope: { teacherId: 't', teacherName: 'x', phones: new Set(phones), ownPhone: null },
});
const plain = { template_key: null, interactive_payload: null, body: null };
const link = { ...plain, template_key: 'lesson_join_link' };
const renewal = { ...plain, template_key: 'academy_package_renewal_link_v1' };
const typed = { ...plain, body: `https://x.test/pay/${'k'.repeat(43)}` };
const marker = {
  ...plain,
  interactive_payload: { type: 'edit', target: 'x', text: 'y' },
};

describe('sync scope', () => {
  it('who may hold which row', () => {
    expect([
      visibleTo('admin', link),
      visibleTo('teacher', link),
      visibleTo('sales', link),
    ]).toEqual([true, true, false]);
    for (const payment of [renewal, typed]) {
      const may = (kind: 'admin' | 'sales' | 'teacher') => visibleTo(kind, payment);
      expect([may('admin'), may('sales'), may('teacher')]).toEqual([true, true, false]);
    }
    for (const kind of ['admin', 'sales', 'teacher'] as const) {
      expect(visibleTo(kind, plain)).toBe(true);
      expect(visibleTo(kind, marker)).toBe(false);
    }
  });

  it('the key: per role, order-free, moves with phones and own numbers, carries no phone', () => {
    const a = syncScope(teacher(['+966500000002', '+966500000001']), new Set(), null);
    const b = syncScope(teacher(['+966500000001', '+966500000002']), new Set(), null);
    expect(a).toEqual(b);
    expect(a.phones).toEqual(['+966500000001', '+966500000002']);
    expect(syncScope(teacher(['+966500000001']), new Set(), null).key).not.toBe(a.key);
    const admin = syncScope({ kind: 'admin' }, new Set(['+966500000009']), null);
    expect(admin).toMatchObject({ phones: null, hide: ['+966500000009'] });
    expect(admin.key).not.toBe(syncScope({ kind: 'sales' }, new Set(['+966500000009']), null).key);
    expect(admin.key).not.toContain('966');
  });

  it('a teacher key: r3 format, moves with the ref secret mark (the phone store wipes)', () => {
    const phones = ['+966500000001'];
    const a = syncScope(teacher(phones), new Set(), 'markAAAA');
    expect(a.key).toMatch(/^teacher:r3:[0-9a-f]{16}$/);
    expect(syncScope(teacher(phones), new Set(), 'markBBBB').key).not.toBe(a.key);
    const before = createHash('sha256')
      .update(JSON.stringify({ phones, hide: [] }))
      .digest('hex');
    expect(a.key).not.toBe(`teacher:${before.slice(0, 16)}`);
  });

  it('staff keys ignore the mark', () => {
    const own = new Set<string>();
    expect(syncScope({ kind: 'admin' }, own, 'markAAAA').key).toBe(
      syncScope({ kind: 'admin' }, own, 'markBBBB').key,
    );
  });
});
