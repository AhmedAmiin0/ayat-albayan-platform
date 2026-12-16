import { describe, expect, it } from 'vitest';
import { reachInfo, TIMEOUT_INFO } from '@/modules/messaging/whatsapp/drivers/transport-info';
import { graphHttpError } from '@/modules/messaging/whatsapp/templates/catalog/template.mapper';
import { readError } from '@/modules/messaging/whatsapp/templates/catalog/template-env';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';

// A timeout or a network failure got no answer: Meta said nothing, so it is never meta_error.

const UNREACHABLE = { code: 'provider_unreachable', message: 'provider_unreachable' };

describe('graphHttpError: the provider never answered', () => {
  it.each([
    ['a timeout', TIMEOUT_INFO],
    ['a dropped connection', reachInfo(true)],
    ['a refused connection', reachInfo(false)],
  ])('%s → 502 provider_unreachable', (_name, info) => {
    const e = new WaError('CRM request failed: The operation was aborted due to timeout', info);
    expect(graphHttpError(e).getStatus()).toBe(502);
    expect(graphHttpError(e).getResponse()).toEqual(UNREACHABLE);
    expect(readError(e)).toEqual({ error: 'provider_unreachable' });
  });

  it('an HTTP answer without a Meta code stays meta_error', () => {
    const e = new WaError('WhatsApp HTTP 500', { code: null, status: 500, lineDown: true });
    expect(graphHttpError(e).getResponse()).toMatchObject({ code: 'meta_error' });
  });

  it('a status-0 error with no transport mark stays meta_error (not configured)', () => {
    const e = new WaError('WhatsApp is not configured', { code: null, status: 0 });
    expect(graphHttpError(e).getResponse()).toMatchObject({ code: 'meta_error' });
  });

  it('an unsupported call stays 409 even with status 0', () => {
    const e = new WaError('x', { code: null, status: 0, unsupported: 'crm', uncertain: true });
    expect(graphHttpError(e).getStatus()).toBe(409);
  });
});
