import { t } from '@ab/mobile-kit';
import { fieldOf, FIELD_ID } from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';
import { importOf } from '@/inbox/leads/crm/contacts/testing/import-fixture';
import { firstChoices, settingsOf } from '@/inbox/leads/crm/contacts/ImportScreen/import-settings';
import {
  targetChoices,
  targetKey,
  targetOf,
  targetWord,
} from '@/inbox/leads/crm/contacts/ImportScreen/import-targets';

test('the first choices keep the server’s guesses, fill, Saudi numbers, no tag, no owner', () => {
  expect(firstChoices(importOf())).toEqual({
    mapping: ['name', 'phone'],
    rule: 'fill',
    country: 'SA',
    tag: '',
    newTag: '',
    owner: 'none',
  });
});

test('a column with no guess is ignored', () => {
  const job = importOf({ columns: ['A', 'B', 'C'], guesses: [{ kind: 'name' }] });
  expect(firstChoices(job).mapping).toEqual(['name', 'ignore', 'ignore']);
});

test('a field target round-trips through its pill key; a bad key is ignored', () => {
  const field = { kind: 'field' as const, field_id: FIELD_ID };
  expect(targetOf(targetKey(field))).toEqual(field);
  expect(targetOf('phone')).toEqual({ kind: 'phone' });
  expect(targetOf('field:not-an-id')).toEqual({ kind: 'ignore' });
  expect(targetOf('nonsense')).toEqual({ kind: 'ignore' });
});

test('the targets: the fixed ones, then each live field; an archived field is not offered', () => {
  const choices = targetChoices([fieldOf(), fieldOf({ id: 'x', archived: true })]);
  expect(choices.map((c) => c.value)).toEqual([
    'ignore',
    'name',
    'phone',
    'instagram',
    'messenger',
    'tags',
    'note',
    `field:${FIELD_ID}`,
  ]);
  expect(targetWord(`field:${FIELD_ID}`, [fieldOf()])).toBe(
    t.crm.contacts.phone.import.fieldTarget.replace('{name}', 'اسم الطالب'),
  );
  expect(targetWord('gone', [])).toBe(t.crm.contacts.phone.import.targets.ignore);
});

test('the settings sent: owner by kind, tag or null, a bad rule or country falls back', () => {
  const base = {
    mapping: ['name'],
    rule: 'skip',
    country: 'EG',
    tag: '',
    newTag: '',
    owner: 'auto',
  };
  expect(settingsOf(base)).toEqual({
    mapping: [{ kind: 'name' }],
    rule: 'skip',
    country: 'EG',
    tag_id: null,
    tag_name: null,
    owner: { kind: 'auto' },
  });
  const person = 'a1000000-0000-4000-8000-0000000000aa';
  const odd = { ...base, rule: 'x', country: 'ZZ', tag: FIELD_ID, owner: person };
  expect(settingsOf(odd)).toEqual({
    mapping: [{ kind: 'name' }],
    rule: 'fill',
    country: 'SA',
    tag_id: FIELD_ID,
    tag_name: null,
    owner: { kind: 'profile', profile_id: person },
  });
  expect(settingsOf({ ...base, owner: 'none' }).owner).toEqual({ kind: 'none' });
});

test('a typed tag goes as tag_name for the run to find or make, never with tag_id', () => {
  const typed = { ...firstChoices(importOf()), tag: FIELD_ID, newTag: '  عملاء المعرض ' };
  expect(settingsOf(typed)).toMatchObject({ tag_id: null, tag_name: 'عملاء المعرض' });
  expect(settingsOf({ ...typed, newTag: ' ' })).toMatchObject({ tag_id: FIELD_ID, tag_name: null });
});
