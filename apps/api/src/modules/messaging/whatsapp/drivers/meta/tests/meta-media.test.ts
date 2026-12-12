import { describe, expect, it } from 'vitest';
import { whatsappClient } from '@/modules/messaging/whatsapp/client-factory';
import { HttpWhatsappClient } from '@/modules/messaging/whatsapp/whatsapp.client';
import { KAPSO_ENV } from '@/modules/messaging/whatsapp/drivers/kapso/kapso.fakes';
import { CRM_ENV } from '@/modules/messaging/whatsapp/drivers/crm/crm.fakes';
import { EVO_BAILEYS } from '@/modules/messaging/whatsapp/drivers/evolution/evolution.fakes';
import { RECORDED, scriptedFetch, STUB_ENV } from '@/modules/messaging/whatsapp/whatsapp.fakes';
import { mediaForm } from '@/modules/messaging/whatsapp/drivers/meta/meta-media';

// A chat document or image by uploaded media id: POST /{phone}/media, then {document:{id}}.
// Meta never fetches a signed link (131053 when it could not). Fake fetch only: no real network.

const PDF = {
  bytes: new TextEncoder().encode('%PDF-1.7'),
  mime: 'application/pdf',
  filename: 'prices.pdf',
};
const UPLOADED = { status: 200, body: { id: 'media-9' } };
const TO = '+966551234567';
const filesOf = (env: typeof STUB_ENV | typeof KAPSO_ENV, f: ReturnType<typeof scriptedFetch>) => {
  const files = new HttpWhatsappClient(env, { fetch: f.fetch, timeoutMs: 1_000 }).files();
  if (!files) throw new Error('no uploader');
  return files;
};

describe('mediaForm', () => {
  it('messaging_product, the file’s own mime as type, and the file part with its name', () => {
    const form = mediaForm(PDF);
    expect(form.get('messaging_product')).toBe('whatsapp');
    expect(form.get('type')).toBe('application/pdf');
    const file = form.get('file');
    expect(file instanceof File ? [file.name, file.type, file.size] : []).toEqual([
      'prices.pdf',
      'application/pdf',
      PDF.bytes.byteLength,
    ]);
  });
});

describe('HttpWhatsappClient.files()', () => {
  it('meta: uploads to /{phone}/media, then a document by id with filename, caption, reply', async () => {
    const f = scriptedFetch(UPLOADED, RECORDED.sendOk);
    const files = filesOf(STUB_ENV, f);
    await expect(files.upload(PDF)).resolves.toBe('media-9');
    const doc = { to: TO, id: 'media-9', kind: 'document', filename: 'prices.pdf' } as const;
    await files.send({ ...doc, caption: 'الأسعار', replyTo: 'wamid.q' });
    expect(f.requests).toMatchObject([
      {
        url: expect.stringMatching(/\/stub-phone\/media$/),
        init: { method: 'POST', body: expect.any(FormData) },
      },
      { url: expect.stringMatching(/\/stub-phone\/messages$/) },
    ]);
    expect(f.requests[1]?.body).toEqual({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: '966551234567',
      type: 'document',
      document: { id: 'media-9', filename: 'prices.pdf', caption: 'الأسعار' },
      context: { message_id: 'wamid.q' },
    });
  });

  it('an image by id: its caption, never a filename; no caption key when there is none', async () => {
    const f = scriptedFetch(RECORDED.sendOk, RECORDED.sendOk);
    const files = filesOf(STUB_ENV, f);
    await files.send({ to: TO, id: 'm1', kind: 'image', filename: 'a.jpg', caption: 'الواجب' });
    await files.send({ to: TO, id: 'm2', kind: 'document', filename: 'b.pdf', caption: null });
    expect(f.requests[0]?.body).toMatchObject({
      type: 'image',
      image: { id: 'm1', caption: 'الواجب' },
    });
    expect(f.requests[0]?.body).not.toHaveProperty('context');
    expect(f.requests[0]?.body).not.toHaveProperty('image.filename');
    expect(f.requests[1]?.body).not.toHaveProperty('document.caption');
  });

  it('kapso: the same upload on its Meta proxy with X-API-Key, never a bearer', async () => {
    const f = scriptedFetch(UPLOADED);
    await filesOf(KAPSO_ENV, f).upload(PDF);
    expect(f.requests).toMatchObject([
      {
        url: 'http://127.0.0.1:4010/kapso/v24.0/stub-phone/media',
        init: { headers: { 'x-api-key': 'fake-kapso-key' } },
      },
    ]);
    expect(f.requests[0]?.init.headers).not.toHaveProperty('authorization');
  });

  it('a refused upload throws; unconfigured, crm and evolution lines have no uploader', async () => {
    const refused = {
      status: 400,
      body: { error: { code: 131053, message: 'Media upload error' } },
    };
    await expect(filesOf(STUB_ENV, scriptedFetch(refused)).upload(PDF)).rejects.toThrow();
    expect(new HttpWhatsappClient(null).files()).toBeNull();
    expect(whatsappClient(CRM_ENV).files?.() ?? null).toBeNull();
    expect(whatsappClient(EVO_BAILEYS).files?.() ?? null).toBeNull();
  });
});
