import { counted } from '@ab/core';
import type { Permission } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import {
  mergeView,
  NOBODY,
  pickerOf,
  resultView,
  shownActions,
} from '@/features/messaging/contacts/list/ContactsPage/BulkBar/bulk-bar.helpers';
import { aRow, aTag } from '@/features/messaging/contacts/testing/contacts-fixture';

const B = t.crm.contacts.web.bulk;
const only =
  (...held: Permission[]) =>
  (key: Permission) =>
    held.includes(key);
const ME = 'e1000000-0000-4000-8000-000000000001';
const HIND = { id: 'b1000000-0000-4000-8000-000000000003', name: 'هند' };

describe('bulk bar rules', () => {
  it('each action needs its key; merge needs exactly two picked', () => {
    const keys = only('contacts.edit', 'inbox.claim', 'inbox.lists', 'contacts.merge');
    expect(shownActions(keys, 2).map((a) => a.action)).toEqual([
      'addTag',
      'removeTag',
      'assign',
      'list',
      'merge',
    ]);
    expect(shownActions(keys, 3).map((a) => a.action)).not.toContain('merge');
    expect(shownActions(only(), 2)).toEqual([]);
  });

  it('assign: claim alone offers only «إليّ»; assign adds the team and «بلا مسؤول»', () => {
    const sources = { tags: [], lists: [], people: [HIND], me: ME };
    const claim = pickerOf('assign', { ...sources, can: only('inbox.claim') });
    expect(claim?.options.map((o) => o.value)).toEqual([ME]);
    const assign = pickerOf('assign', { ...sources, can: only('inbox.assign') });
    expect(assign?.options.map((o) => o.value)).toEqual([ME, HIND.id, NOBODY]);
  });

  it('adding a tag offers live tags; a list offers only hand-kept lists', () => {
    const lists = [
      { id: 'l1', name: 'يدوية', count: 1, auto_rule: null },
      { id: 'l2', name: 'تلقائية', count: 1, auto_rule: 'subscribed' as const },
    ];
    const sources = {
      tags: [aTag(1), aTag(2, { archived: true })],
      lists,
      people: [],
      me: null,
      can: only(),
    } as const;
    expect(pickerOf('addTag', sources)?.options.map((o) => o.value)).toEqual([aTag(1).id]);
    expect(pickerOf('removeTag', sources)?.options).toHaveLength(2);
    expect(pickerOf('list', sources)?.options.map((o) => o.value)).toEqual(['l1']);
    expect(pickerOf('merge', sources)).toBeNull();
    expect(pickerOf(null, sources)).toBeNull();
  });

  it('names every skipped contact with its reason', () => {
    const view = resultView(
      { done: [aRow(1).id], skipped: [{ id: aRow(2).id, reason: 'no_chat' }] },
      [aRow(1), aRow(2)],
    );
    expect(view.head).toBe(counted(B.done, 1));
    expect(view.skipped).toEqual([
      { id: aRow(2).id, line: `جهة 2: ${t.crm.contacts.common.skip.no_chat}` },
    ]);
  });

  it('a merge reads merged or its refusal', () => {
    expect(mergeView({ done: [aRow(1).id], skipped: [] }).head).toBe(B.merged);
    const refused = mergeView({ done: [], skipped: [{ id: aRow(1).id, reason: 'two_teachers' }] });
    expect(refused.head).toBe(
      B.mergeRefused.replace('{reason}', t.crm.contacts.common.skip.two_teachers),
    );
  });
});
