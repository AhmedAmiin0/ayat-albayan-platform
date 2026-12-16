import { describe, expect, it } from 'vitest';
import { teacherJoinRoutes } from '../teacher-join.routes';
import { teacherJoinTargetSchema, teacherJoinTokenSchema } from '../teacher-join.schemas';

const LESSON = '7f1c2a54-2b8e-4c11-9d3a-0a1b2c3d4e5f';

describe('teacherJoinTokenSchema', () => {
  it('takes the body.signature shape of a signed join token', () => {
    expect(teacherJoinTokenSchema.safeParse('AbC_d-12345.sig_-9').success).toBe(true);
  });

  it('refuses a token without a signature, a path or an oversized value', () => {
    expect(teacherJoinTokenSchema.safeParse('abcdefghijkl').success).toBe(false);
    expect(teacherJoinTokenSchema.safeParse('abc/../def.ghi').success).toBe(false);
    expect(teacherJoinTokenSchema.safeParse(`${'a'.repeat(100)}.b`).success).toBe(false);
  });
});

describe('teacherJoinTargetSchema', () => {
  it('reads a classroom target without a url', () => {
    const target = { where: 'classroom', lesson_id: LESSON, url: null };
    expect(teacherJoinTargetSchema.parse(target)).toEqual(target);
  });

  it('needs a url for an external lesson', () => {
    const bare = { where: 'external', lesson_id: LESSON, url: null };
    expect(teacherJoinTargetSchema.safeParse(bare).success).toBe(false);
  });

  it('refuses an external url that is not http(s)', () => {
    const script = { where: 'external', lesson_id: LESSON, url: 'javascript:alert(1)' };
    expect(teacherJoinTargetSchema.safeParse(script).success).toBe(false);
  });

  it('is served under the teacher paths', () => {
    expect(teacherJoinRoutes.target.path).toBe('/teacher/join-links/:token');
    expect(teacherJoinRoutes.target.permissions).toEqual(['self.teacher']);
  });
});
