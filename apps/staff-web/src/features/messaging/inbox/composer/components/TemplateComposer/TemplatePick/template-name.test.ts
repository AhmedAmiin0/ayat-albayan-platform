import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { templateName } from './template-name';

describe('templateName', () => {
  it('reads the Arabic name, else shows the key', () => {
    const [key = '', name] = Object.entries(t.templates.names)[0] ?? [];
    expect(templateName(key)).toBe(name);
    expect(templateName('no_such_key')).toBe('no_such_key');
  });
});
