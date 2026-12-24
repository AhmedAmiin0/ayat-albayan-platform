import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { dbError } from '../../support/core/db-error';
import { pipelineOf } from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migration 20261230000130): two live
// pipelines, or two live stages of one pipeline, never share a name once trimmed and case-folded;
// an archived one frees its name, and another pipeline may use it. Rolled back; database only.

const constraintOf = async (tx: Tx, run: () => Promise<unknown>) =>
  tx.savepoint(run).then(
    () => 'ok',
    (e: unknown) => {
      const { code, message } = dbError(e);
      const name = /constraint "([^"]+)"/.exec(message ?? '')?.[1] ?? '';
      return `${code ?? ''} ${name}`;
    },
  );

test.describe('live names are unique (20261230000130)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a second live pipeline of the same name is refused, an archived one frees it', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const save = (id: string | null, name: string) => () =>
        tx`select public.crm_pipeline_save(${admin}::uuid, ${id}::uuid, ${name})`;
      const [made] = await tx<{ id: string }[]>`select public.crm_pipeline_save(${admin}::uuid,
        null, 'Family Packages') as id`;
      const first = made?.id ?? '';
      expect(await constraintOf(tx, save(null, '  family packages '))).toBe(
        '23505 pipelines_live_name_key',
      );
      const other = await pipelineOf(tx, ['أولى']);
      expect(await constraintOf(tx, save(other.id, 'FAMILY PACKAGES'))).toBe(
        '23505 pipelines_live_name_key',
      );
      await tx`update public.pipelines set archived_at = now() where id = ${first}`;
      expect(await constraintOf(tx, save(null, 'Family Packages'))).toBe('ok');
    });
  });

  test('two live stages of one pipeline never share a name; two pipelines may', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const one = await pipelineOf(tx, ['عرض السعر', 'تواصل']);
      const two = await pipelineOf(tx, ['تواصل']);
      const save = (input: { pipeline: string; id: string | null; name: string }) => () =>
        tx`select public.crm_stage_save(${admin}::uuid, ${input.pipeline}::uuid,
          ${input.id}::uuid, ${input.name})`;
      expect(
        await constraintOf(tx, save({ pipeline: one.id, id: null, name: ' عرض السعر ' })),
      ).toBe('23505 pipeline_stages_live_name_key');
      const second = one.stages[1] ?? '';
      expect(
        await constraintOf(tx, save({ pipeline: one.id, id: second, name: 'عرض السعر' })),
      ).toBe('23505 pipeline_stages_live_name_key');
      expect(await constraintOf(tx, save({ pipeline: two.id, id: null, name: 'عرض السعر' }))).toBe(
        'ok',
      );
    });
  });
});
