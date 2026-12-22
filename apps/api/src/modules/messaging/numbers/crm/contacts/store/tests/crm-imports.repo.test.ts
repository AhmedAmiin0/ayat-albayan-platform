import { describe, expect, it } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { MAX_ROWS } from '@/common/db/read-all';
import { CrmImportsRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-imports.repo';

const BY = 'a0000000-0000-4000-8000-000000000001';
const tagId = (i: number) => `b0000000-0000-4000-8000-${String(i).padStart(12, '0')}`;

/** An rpc stand-in that answers each name with a tag and records how many calls overlap. */
function tagsDb() {
  const seen = { asked: [] as string[][], inFlight: 0, most: 0 };
  const rpc = async (_fn: string, args: { p_names: string[] }) => {
    seen.asked.push(args.p_names);
    seen.inFlight += 1;
    seen.most = Math.max(seen.most, seen.inFlight);
    await Promise.resolve();
    seen.inFlight -= 1;
    const data = args.p_names.map((name) => ({ name, tag_id: tagId(Number(name.slice(1))) }));
    return { data, error: null };
  };
  return { db: { rpc } as unknown as Db, seen };
}

describe('CrmImportsRepo.tags', () => {
  it('sends 1,001 names in batches of MAX_ROWS, one after another, and loses none', async () => {
    const names = Array.from({ length: MAX_ROWS + 1 }, (_, i) => `t${i}`);
    const { db, seen } = tagsDb();
    const tags = await new CrmImportsRepo(db).tags(names, BY);
    expect(seen.asked.map((a) => a.length)).toEqual([MAX_ROWS, 1]);
    expect(seen.most).toBe(1);
    expect(tags.size).toBe(MAX_ROWS + 1);
    expect(tags.get(`t${MAX_ROWS}`)).toBe(tagId(MAX_ROWS));
  });

  it('sends nothing for no names', async () => {
    const { db, seen } = tagsDb();
    expect((await new CrmImportsRepo(db).tags([], BY)).size).toBe(0);
    expect(seen.asked).toEqual([]);
  });
});
