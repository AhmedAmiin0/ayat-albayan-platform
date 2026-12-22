import type { CrmTagCreate } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows, type PgErrorMap } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import type { CrmTagRecord, CrmTagUpdate } from './store.types';

const TAG = 'id, name, color, archived_at, members:contact_tags(count)';
const TAGS_MAX = 500;

/** The name is unique ignoring case and surrounding spaces (tags_name_key). */
const TAKEN: PgErrorMap = { constraints: { tags_name_key: () => conflict('tag_name_taken') } };

interface CountedTag {
  id: string;
  name: string;
  color: number;
  archived_at: string | null;
  members: { count: number }[];
}

const counted = ({ members, ...tag }: CountedTag): CrmTagRecord => ({
  ...tag,
  contacts: members[0]?.count ?? 0,
});

@Injectable()
export class CrmTagsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async all(): Promise<CrmTagRecord[]> {
    const found = rows(
      await this.db.from('tags').select(TAG).order('name').order('id').limit(TAGS_MAX),
    );
    return found.map(counted);
  }

  async one(id: string): Promise<CrmTagRecord | null> {
    const found = maybe(await this.db.from('tags').select(TAG).eq('id', id).maybeSingle());
    return found === null ? null : counted(found);
  }

  /** Which of these tags exist and are not archived, one read. */
  async live(ids: readonly string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set();
    const found = rows(
      await this.db
        .from('tags')
        .select('id')
        .in('id', [...ids])
        .is('archived_at', null)
        .limit(ids.length),
    );
    return new Set(found.map((t) => t.id));
  }

  async create(input: CrmTagCreate & { by: string }): Promise<CrmTagRecord> {
    const row = { name: input.name, color: input.color, created_by: input.by };
    const made = maybe(await this.db.from('tags').insert(row).select(TAG).single(), TAKEN);
    return counted(made);
  }

  /** The file's new tag names, made in one write (the import needs no tags.manage). */
  async createMany(names: readonly string[], by: string): Promise<CrmTagRecord[]> {
    if (names.length === 0) return [];
    const made = rows(
      await this.db
        .from('tags')
        .insert(names.map((name) => ({ name, created_by: by })))
        .select(TAG),
      TAKEN,
    );
    return made.map(counted);
  }

  /** null when no such tag. */
  async update(id: string, patch: CrmTagUpdate): Promise<CrmTagRecord | null> {
    const found = maybe(
      await this.db.from('tags').update(patch).eq('id', id).select(TAG).maybeSingle(),
      TAKEN,
    );
    return found === null ? null : counted(found);
  }
}
