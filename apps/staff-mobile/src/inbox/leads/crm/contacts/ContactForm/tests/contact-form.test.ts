import { t } from '@ab/mobile-kit';
import { detailOf } from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';
import {
  checkCreate,
  editPatch,
  emptyDraft,
  typedHandles,
} from '@/inbox/leads/crm/contacts/ContactForm/contact-form';

const F = t.crm.contacts.phone.form;
const blank = { name: '', phone: '', instagram: '', messenger: '' };

test('a number or a handle is needed', () => {
  expect(checkCreate(blank).errors).toEqual([F.needOne]);
});

test('a local or international number becomes E.164 (rule 7)', () => {
  const check = checkCreate({ ...blank, phone: '+966 50 000 0101', name: ' أم يوسف ' });
  expect(check.errors).toEqual([]);
  expect(check.create).toEqual({ name: 'أم يوسف', phone: '+966500000101', handles: [] });
});

test('a broken number says why, in the shared phone words', () => {
  const check = checkCreate({ ...blank, phone: 'abc' });
  expect(check.errors).toEqual([t.common.phoneErrors.not_a_number]);
});

test('handles lose «@» and capitals; a handle with spaces is refused', () => {
  expect(typedHandles({ ...blank, instagram: '@Name.123' })).toEqual([
    { channel: 'instagram', handle: 'name.123' },
  ]);
  const check = checkCreate({ ...blank, messenger: 'two words' });
  expect(check.errors).toEqual([F.badHandle, F.needOne]);
});

test('an edit sends a typed name only when no official record names the contact', () => {
  const typed = detailOf({ name_source: 'typed' });
  const lead = detailOf({ name_source: 'lead' });
  const draft = { ...blank, name: 'اسم' };
  expect(editPatch(typed, draft, []).name).toBe('اسم');
  expect(editPatch(typed, { ...draft, name: ' ' }, []).name).toBeNull();
  expect(editPatch(lead, draft, []).name).toBeUndefined();
  expect(emptyDraft(lead).name).toBe('');
  expect(emptyDraft(typed).name).toBe('أم يوسف');
});
