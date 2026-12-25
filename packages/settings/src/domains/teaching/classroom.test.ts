import { describe, expect, it } from 'vitest';
import { settingDef } from '../../registry';
import { CLASSROOM_SERVER_MODES, classroomServerModeSchema } from '..';

describe('the classroom server settings (docs/80 §1, docs/81 §1)', () => {
  it('offers Agora beside the two LiveKit servers, and stays automatic by default', () => {
    expect(CLASSROOM_SERVER_MODES).toEqual(['auto', 'cloud', 'local', 'agora']);
    expect(classroomServerModeSchema.safeParse('agora').success).toBe(true);
    expect(settingDef('classroom_server')).toMatchObject({
      default: 'auto',
      options: CLASSROOM_SERVER_MODES,
    });
  });

  it('stops Agora under the 41 hours of its free plan; 0 never uses it', () => {
    expect(settingDef('classroom_agora_hours')).toMatchObject({
      type: 'int',
      default: 40,
      min: 0,
      max: 10_000,
    });
  });
});
