import { describe, expect, it } from 'vitest';
import { isFamilyRequest, PROPOSAL_REQUESTERS, proposalRequesterSchema } from '../proposals';

describe('proposalRequesterSchema', () => {
  it('accepts the teacher and the family and nothing else', () => {
    expect(proposalRequesterSchema.options).toEqual([...PROPOSAL_REQUESTERS]);
    expect(proposalRequesterSchema.validate('admin')).toBe(false);
  });
});

describe('isFamilyRequest', () => {
  it('is true for the family only: not for a teacher, an unnamed requester or no request', () => {
    expect(isFamilyRequest({ requested_by: 'family' })).toBe(true);
    expect(isFamilyRequest({ requested_by: 'teacher' })).toBe(false);
    expect(isFamilyRequest({})).toBe(false);
    expect(isFamilyRequest(null)).toBe(false);
  });
});
