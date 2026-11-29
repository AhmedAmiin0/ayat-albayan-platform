import { describe, expect, it } from 'vitest';
import { clientHeadersSchema } from '@/modules/messaging/notification-rules/rules-inputs.schemas';

describe('clientHeadersSchema', () => {
  it('keeps a single or repeated X-AB-Client value', () => {
    expect(clientHeadersSchema.parse({ 'x-ab-client': 'web/1.2.0' })).toEqual({
      'x-ab-client': 'web/1.2.0',
    });
    expect(clientHeadersSchema.parse({ 'x-ab-client': ['a/1', 'b/2'] })).toEqual({
      'x-ab-client': ['a/1', 'b/2'],
    });
  });

  it('reads a missing or unreadable value as absent and drops other headers', () => {
    expect(clientHeadersSchema.parse({ host: 'x' })).toEqual({ 'x-ab-client': undefined });
    expect(clientHeadersSchema.parse({ 'x-ab-client': 7 })).toEqual({ 'x-ab-client': undefined });
  });
});
