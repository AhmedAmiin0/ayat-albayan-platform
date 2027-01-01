import { systemPermissionsOf } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import ar from '../../../../../i18n/ar.json' with { type: 'json' };
import en from '../../../../../i18n/en.json' with { type: 'json' };
import { saveNumberRoutes as routes } from '../save-number.routes';
import { SAVE_NUMBER_ERRORS, saveNumberAnswerSchema } from '../save-number.schemas';
import { canSaveNumber } from '../thread-people';

const ID = '00000000-0000-4000-8000-000000000001';
const NOBODY = { lead_id: null, guardian_id: null, teacher_id: null };

describe('saveNumberRoutes: the number of a chat becomes a lead (R-LEAD-01)', () => {
  it('is one POST under the chat, named by its phone, with no body', () => {
    const lines = Object.values(routes).map((r) => `${r.method} ${r.path}`);
    expect(lines).toEqual(['POST /threads/:phone/lead']);
    expect(routes.save).not.toHaveProperty('body');
    expect(routes.save.params.parse({ phone: '+966501234567' })).toEqual({
      phone: '+966501234567',
    });
    expect(routes.save.params.safeParse({ phone: 'abc' }).success).toBe(false);
  });

  it('asks for the key that opens the chat, which the admin and sales hold', () => {
    expect([routes.save.permissions, routes.save.tags]).toEqual([['inbox.read'], ['inbox']]);
    for (const role of ['admin', 'sales'] as const) {
      expect(systemPermissionsOf(role)).toContain('inbox.read');
    }
  });

  it('answers the lead and whether this press made it, and nothing about the person', () => {
    const answer = { lead_id: ID, created: true };
    expect(routes.save.response.parse(answer)).toEqual(answer);
    expect(saveNumberAnswerSchema.safeParse({ lead_id: ID }).success).toBe(false);
    const named = { ...answer, phone_e164: '+966501234567' };
    expect(saveNumberAnswerSchema.parse(named)).toEqual(answer);
  });

  it('has a text for the button, its two outcomes and every refusal, in both languages', () => {
    for (const { inbox } of [ar, en]) {
      const { action, done, already, errors } = inbox.saveNumber;
      expect([action, done, already].filter((text) => !text.trim())).toEqual([]);
      expect(Object.keys(errors).sort()).toEqual([...SAVE_NUMBER_ERRORS].sort());
      expect(Object.values(errors).filter((text) => !text.trim())).toEqual([]);
    }
  });
});

describe('canSaveNumber', () => {
  it('only a chat whose number is no lead, family or teacher', () => {
    expect(canSaveNumber(NOBODY)).toBe(true);
    expect(canSaveNumber({ ...NOBODY, lead_id: ID })).toBe(false);
    expect(canSaveNumber({ ...NOBODY, guardian_id: ID })).toBe(false);
    expect(canSaveNumber({ ...NOBODY, teacher_id: ID })).toBe(false);
  });
});
