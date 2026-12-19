import { describe, expect, it } from 'vitest';
import { CRM_PERMISSION_KEYS } from '../catalog.crm';
import { defaultGrantsOf, permissionGroups, PERMISSIONS, systemPermissionsOf } from '../catalog';

const crmOf = (role: Parameters<typeof defaultGrantsOf>[0]) =>
  defaultGrantsOf(role).filter((k) => (CRM_PERMISSION_KEYS as readonly string[]).includes(k));

describe('the crm permission keys (docs/77 §5)', () => {
  it('adds the 23 keys of the table, in the crm area', () => {
    expect(CRM_PERMISSION_KEYS).toHaveLength(23);
    for (const key of CRM_PERMISSION_KEYS) expect(PERMISSIONS).toContain(key);
    expect(permissionGroups().find((g) => g.area === 'crm')?.keys).toEqual([...CRM_PERMISSION_KEYS]);
  });

  it('the admin holds every one', () => {
    expect(crmOf('admin')).toEqual([...CRM_PERMISSION_KEYS]);
  });

  it('sales: read all, claim, notes, close, AI, templates after the window, contacts and pipeline', () => {
    expect(crmOf('sales')).toEqual([
      'inbox.read_all',
      'inbox.claim',
      'inbox.notes',
      'inbox.close',
      'inbox.ai_suggest',
      'inbox.template_after_window',
      'contacts.read',
      'contacts.edit',
      'pipeline.read',
      'pipeline.move',
    ]);
  });

  it('teacher: notes, close and AI suggestions only', () => {
    expect(crmOf('teacher')).toEqual(['inbox.notes', 'inbox.close', 'inbox.ai_suggest']);
  });

  it('the assistant role has no inbox today, so it gains nothing; portal roles nothing', () => {
    for (const role of ['assistant', 'guardian', 'student'] as const) expect(crmOf(role)).toEqual([]);
  });

  it('keeps every existing inbox grant exactly as it was', () => {
    for (const key of ['inbox.read', 'inbox.send'])
      for (const role of ['teacher', 'sales'] as const) expect(systemPermissionsOf(role)).toContain(key);
    expect(systemPermissionsOf('sales')).toContain('inbox.lists');
    expect(systemPermissionsOf('teacher')).not.toContain('inbox.lists');
    for (const role of ['teacher', 'sales'] as const)
      expect(systemPermissionsOf(role)).not.toContain('inbox.media');
  });
});
