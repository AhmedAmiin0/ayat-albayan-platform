import { describe, expect, it } from 'vitest';
import { functionBody, migration } from './contact-migrations.test-util';

const follow = migration('20261229000162_contact_name_follow.sql');

describe('migration 20261229000162: the name follows the official record', () => {
  it.each([
    ['leads', 'name'],
    ['guardians', 'name'],
    ['teachers', 'display_name_ar'],
  ])('fires on %s only when %s changed', (table, column) => {
    expect(follow.flat).toContain(
      `after update of ${column} on public.${table} for each row ` +
        `when (new.${column} is distinct from old.${column})`,
    );
  });

  it('writes the official name only where it differs and tells contact.updated', () => {
    const body = functionBody(follow.flat, 'crm_contacts_name_follow');
    expect(body).toContain('set display_name = public.crm_contacts_official_name(c.id)');
    expect(body).toContain('c.display_name is distinct from public.crm_contacts_official_name');
    expect(body).toContain("perform public.crm_contacts_tell('contact.updated'");
  });

  it('only warns on a failure and never writes the record itself', () => {
    expect(follow.sql).toContain("exception when others then\n  raise warning 'crm_contacts_name");
    expect(follow.sql).not.toMatch(/update public\.(leads|guardians|teachers)\b/);
  });
});
