import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { sendLinkLabel, sentLinkText } from './send-link-text';

describe('sendLinkLabel', () => {
  it('is the plain action for a lesson with one student', () => {
    expect(sendLinkLabel('سارة', false)).toBe(t.classroom.sendLink);
  });

  it('names the student when the lesson has several', () => {
    expect(sendLinkLabel('سارة', true)).toBe(
      `${t.classroom.sendLink} ${t.classroom.sendLinkTo.replace('{name}', 'سارة')}`,
    );
  });
});

describe('sentLinkText', () => {
  it('is null before anything is sent', () => {
    expect(sentLinkText(undefined)).toBeNull();
  });

  it('says sent, or sent again for a replayed send', () => {
    expect(sentLinkText({ replayed: false })).toBe(t.classroom.linkSent);
    expect(sentLinkText({})).toBe(t.classroom.linkSent);
    expect(sentLinkText({ replayed: true })).toBe(t.classroom.linkResent);
  });
});
