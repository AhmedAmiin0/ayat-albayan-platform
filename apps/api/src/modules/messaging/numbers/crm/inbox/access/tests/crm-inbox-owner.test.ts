import { describe, expect, it } from 'vitest';
import { askedOwner, ownerFor, type CrmViewer } from '@/modules/messaging/numbers/crm/inbox/access';

const HERSELF = { id: 'a0000000-0000-4000-8000-000000000003', name: 'أبرار' };
const COLLEAGUE = { id: 'a0000000-0000-4000-8000-000000000002', name: 'سارة' };

const teacher: CrmViewer = {
  id: HERSELF.id,
  role: 'teacher',
  preview: null,
  keys: [],
  masked: true,
};
const sales: CrmViewer = { ...teacher, role: 'sales', masked: false };
const previewAsTeacher: CrmViewer = { ...teacher, preview: 'teacher' };

describe('ownerFor: who holds the chat, as each viewer may know it', () => {
  it('a teacher reads herself as the owner', () => {
    expect(ownerFor(teacher, HERSELF)).toEqual({ assignee: HERSELF, held: false });
  });

  it('a teacher learns that a colleague holds it, never who', () => {
    expect(ownerFor(teacher, COLLEAGUE)).toEqual({ assignee: null, held: true });
  });

  it('a chat nobody holds is not held', () => {
    expect(ownerFor(teacher, null)).toEqual({ assignee: null, held: false });
  });

  it('staff read the owner by name and never get `held`', () => {
    expect(ownerFor(sales, COLLEAGUE)).toStrictEqual({ assignee: COLLEAGUE });
    expect(ownerFor(sales, null)).toStrictEqual({ assignee: null });
  });

  it("the admin's own chat in a preview as teacher is held by a colleague, as a teacher reads it", () => {
    expect(ownerFor(previewAsTeacher, HERSELF)).toEqual({ assignee: null, held: true });
  });
});

describe('askedOwner: the owner a list may be filtered by', () => {
  it('a teacher filters by herself only: by a colleague the row count would name the owner', () => {
    expect(askedOwner(teacher, HERSELF.id)).toBe(HERSELF.id);
    expect(askedOwner(teacher, COLLEAGUE.id)).toBeNull();
    expect(askedOwner(previewAsTeacher, HERSELF.id)).toBeNull();
  });

  it('staff filter by anyone; no filter stays none', () => {
    expect(askedOwner(sales, COLLEAGUE.id)).toBe(COLLEAGUE.id);
    expect(askedOwner(sales, undefined)).toBeNull();
    expect(askedOwner(teacher, undefined)).toBeNull();
  });
});
