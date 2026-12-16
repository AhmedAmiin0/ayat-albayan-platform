import { numberCreateSchema } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { numberView } from '@/features/messaging/numbers/numbers.fixture';
import { APP_ID } from '@/features/messaging/numbers/meta-apps/testing/meta-apps.fixture';
import { createBody, draftOf, updateBody } from './number-form';

const draft = { ...draftOf(), label: 'Main', phone_number_id: '1000000001' };

describe('number-form meta_app_id (docs/71 part 1)', () => {
  it('a draft starts on the record’s app, or «بدون» (empty)', () => {
    expect(draftOf().meta_app_id).toBe('');
    expect(draftOf(numberView()).meta_app_id).toBe('');
    expect(draftOf(numberView({ meta_app_id: APP_ID })).meta_app_id).toBe(APP_ID);
  });

  it('createBody sends the picked app, null for none and always null on Evolution', () => {
    expect(createBody(draft).meta_app_id).toBeNull();
    const linked = createBody({ ...draft, meta_app_id: APP_ID });
    expect(linked.meta_app_id).toBe(APP_ID);
    expect(numberCreateSchema.safeParse(linked).success).toBe(true);
    const evolution = { ...draft, provider: 'evolution' as const, meta_app_id: APP_ID };
    expect(createBody(evolution).meta_app_id).toBeNull();
  });

  it('only a Meta number links an app: Kapso and the CRM always send null', () => {
    for (const provider of ['kapso', 'crm'] as const) {
      expect(createBody({ ...draft, provider, meta_app_id: APP_ID }).meta_app_id).toBeNull();
    }
  });

  it('moving a linked number off Meta unlinks it', () => {
    const view = numberView({ meta_app_id: APP_ID });
    const body = updateBody(view, { ...draftOf(view), provider: 'kapso' });
    expect(body).toMatchObject({ provider: 'kapso', meta_app_id: null });
  });

  it('updateBody sends meta_app_id only when it changed', () => {
    const view = numberView({ meta_app_id: APP_ID });
    expect(updateBody(view, draftOf(view))).toEqual({});
    expect(updateBody(view, { ...draftOf(view), meta_app_id: '' })).toEqual({ meta_app_id: null });
    expect(
      updateBody(numberView(), { ...draftOf(), ...draftOf(numberView()), meta_app_id: APP_ID }),
    ).toEqual({ meta_app_id: APP_ID });
  });
});
