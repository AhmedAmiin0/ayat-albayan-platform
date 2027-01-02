import { describe, expect, it } from 'vitest';
import { answerOf } from '@/common/db/testing/db-answer';
import { pipelineViewer } from '@/modules/sales/pipeline/board/pipeline-viewer';

const user = { id: 'u1', email: null, role: 'sales' as const };

describe('pipelineViewer', () => {
  it('may move only with the key; without any keys they see and move nothing', () => {
    const seen = { id: 'u1', base: 'sales' };
    const keys = ['pipeline.move'] as const;
    expect(pipelineViewer({ ...user, permissions: keys })).toEqual({
      ...{ ...seen, keys, canMove: true },
    });
    expect(pipelineViewer(user)).toEqual({ ...seen, keys: [], canMove: false });
  });

  it('a teacher is refused whatever their keys say', () => {
    const asked = () =>
      pipelineViewer({ ...user, role: 'teacher', permissions: ['pipeline.move'] });
    const refused = (() => {
      try {
        return asked();
      } catch (error) {
        return answerOf(error);
      }
    })();
    expect(refused).toMatchObject({ status: 403, body: { code: 'pipeline_forbidden' } });
  });
});
