import { describe, expect, it } from 'vitest';
import {
  crmAnswerDraftBodySchema,
  crmAnswerReplySchema,
  crmAnswerSettingsSaveSchema,
  crmAnswerStateBodySchema,
  crmAnswerUseQuerySchema,
  crmKnowledgeAddSchema,
  crmKnowledgeEditSchema,
} from '../index';

const ID = 'c0000000-0000-4000-8000-0000000000c1';
const REQ = '5f0c2a52-8a54-4f7b-9f0e-1b2c3d4e5f60';

describe('answers contracts (docs/77 §8)', () => {
  it('a draft asks for one chat with a request id, nothing else', () => {
    expect(crmAnswerDraftBodySchema.parse({ conversation_id: ID, request_id: REQ })).toEqual({
      conversation_id: ID,
      request_id: REQ,
    });
    expect(crmAnswerDraftBodySchema.safeParse({ conversation_id: ID }).success).toBe(false);
  });

  it('a reply is a draft with sources or a hand-over with a reason, never both', () => {
    const draft = { kind: 'draft', id: ID, text: 'نعم', sources: [{ id: ID, title: 'المواعيد' }] };
    expect(crmAnswerReplySchema.parse(draft)).toEqual(draft);
    const over = { kind: 'hand_over', id: ID, reason: 'payment' };
    expect(crmAnswerReplySchema.parse(over)).toEqual(over);
    expect(crmAnswerReplySchema.safeParse({ ...over, reason: 'whatever' }).success).toBe(false);
  });

  it('knowledge texts keep the size limits of the table', () => {
    expect(crmKnowledgeAddSchema.parse({ title: ' أ ', body: 'ب' })).toEqual({
      title: 'أ',
      body: 'ب',
      active: true,
    });
    expect(crmKnowledgeAddSchema.safeParse({ title: 'x'.repeat(121), body: 'y' }).success).toBe(
      false,
    );
    expect(crmKnowledgeAddSchema.safeParse({ title: 'x', body: 'y'.repeat(8001) }).success).toBe(
      false,
    );
  });

  it('an edit names the version it read and changes at least one thing', () => {
    expect(crmKnowledgeEditSchema.safeParse({ version: 2 }).success).toBe(false);
    expect(crmKnowledgeEditSchema.parse({ version: 2, active: false })).toEqual({
      version: 2,
      active: false,
    });
  });

  it('a person marks a draft sent, changed or refused, and nothing more', () => {
    expect(crmAnswerStateBodySchema.safeParse({ state: 'shown' }).success).toBe(false);
    expect(crmAnswerStateBodySchema.parse({ state: 'changed' })).toEqual({ state: 'changed' });
  });

  it('the settings refuse a tone over 1,000 characters and an unknown mode', () => {
    const ok = {
      mode: 'draft',
      max_per_chat: 3,
      when: 'outside_hours',
      families: false,
      provider: 'claude',
      tone: 'ردود قصيرة',
      model: '',
    };
    expect(crmAnswerSettingsSaveSchema.parse(ok)).toEqual(ok);
    expect(crmAnswerSettingsSaveSchema.safeParse({ ...ok, tone: 'x'.repeat(1001) }).success).toBe(
      false,
    );
    expect(crmAnswerSettingsSaveSchema.safeParse({ ...ok, mode: 'always' }).success).toBe(false);
    expect(crmAnswerSettingsSaveSchema.safeParse({ ...ok, model: 'gpt 4' }).success).toBe(false);
    expect(crmAnswerSettingsSaveSchema.parse({ ...ok, model: 'claude-opus-5-5' }).model).toBe(
      'claude-opus-5-5',
    );
  });

  it('the use page asks for a month or none', () => {
    expect(crmAnswerUseQuerySchema.parse({})).toEqual({});
    expect(crmAnswerUseQuerySchema.parse({ month: '2026-12' })).toEqual({ month: '2026-12' });
    expect(crmAnswerUseQuerySchema.safeParse({ month: '2026-13' }).success).toBe(false);
  });
});
