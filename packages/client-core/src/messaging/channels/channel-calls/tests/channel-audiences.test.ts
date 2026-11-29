import { describe, expect, it } from 'vitest';
import { channelCallsByAudience } from '..';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { page, STUDENT } from './answers.test-util';

describe('channelCallsByAudience', () => {
  it.each([
    ['teacher', `/teachers/me/channels/${STUDENT}/messages`],
    ['portal', `/portal/students/${STUDENT}/channel/messages`],
    ['admin', `/students/${STUDENT}/channel/messages`],
    ['sales', `/sales/students/${STUDENT}/channel/messages`],
  ] as const)('reads the %s chat at its own route', async (audience, path) => {
    const api = answeringCall(page);
    await channelCallsByAudience(api.call)[audience].page({ studentId: STUDENT });
    expect(api.reads()).toEqual([{ method: 'GET', path }]);
  });
});
