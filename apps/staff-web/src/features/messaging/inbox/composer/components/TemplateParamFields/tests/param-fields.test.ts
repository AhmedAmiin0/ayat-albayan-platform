import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import {
  buttonLink,
  flagged,
  paramView,
  requiredText,
  slotError,
} from '@/features/messaging/inbox/composer/components/TemplateParamFields/param-fields';

describe('slotError', () => {
  it('asks for a lesson for a lesson time, else names the field', () => {
    expect(slotError('Name', true)).toBe(t.inbox.composer.pickLesson);
    expect(slotError('Name', false)).toBe(requiredText('Name'));
    expect(requiredText('Name')).toContain('Name');
  });
});

describe('flagged', () => {
  it('gives the text only for a missing slot', () => {
    expect(flagged(['button'], 'button', 'e')).toBe('e');
    expect(flagged([], 'button', 'e')).toBeUndefined();
  });
});

describe('buttonLink', () => {
  it('puts the trimmed suffix in, or keeps the placeholder', () => {
    expect(buttonLink('https://x.test/{{1}}', ' abc ')).toBe('https://x.test/abc');
    expect(buttonLink('https://x.test/{{1}}', ' ')).toBe('https://x.test/{{1}}');
    expect(buttonLink('https://x.test/{{1}}', undefined)).toBe('https://x.test/{{1}}');
  });
});

describe('paramView', () => {
  it('has no button link or free slot for a plain template', () => {
    const view = paramView(template(), {});
    expect(view.url).toBeNull();
    expect(view.free).toBeNull();
    expect(view.preview).toEqual(expect.any(String));
    expect(view.block.buttons).toEqual([]);
  });
});
