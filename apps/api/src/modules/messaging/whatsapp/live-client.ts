import type { WaLine } from '@ab/catalog';
import { allowedRecipients, lineEnvs, lineProvider, loadEnv } from '@/config/env/env';
import { whatsappClient } from './client-factory';
import type { FileUpload, VoiceUpload } from './media-upload.types';
import { WaError, type ReactionSend, type WaSent, type WhatsappClient } from './whatsapp.types';

/**
 * One line's client that reads its config per call (integration config in the database): an
 * admin's change of a WA_* value or token applies to the next call, no restart. The client
 * (client-factory.ts: by the line's driver) is rebuilt only when that line's config (or the
 * allow-list) changed.
 */
export class LiveWhatsappClient implements WhatsappClient {
  private cached: { fingerprint: string; client: WhatsappClient } | null = null;

  constructor(private readonly line: WaLine) {}

  configured(): boolean {
    return this.current().configured();
  }
  canUploadSamples(): boolean {
    return this.current().canUploadSamples();
  }
  sendTemplate(...a: Parameters<WhatsappClient['sendTemplate']>): ReturnType<WhatsappClient['sendTemplate']> {
    return this.current().sendTemplate(...a);
  }
  sendText(...a: Parameters<WhatsappClient['sendText']>): ReturnType<WhatsappClient['sendText']> {
    return this.current().sendText(...a);
  }
  sendDocument(...a: Parameters<WhatsappClient['sendDocument']>): ReturnType<WhatsappClient['sendDocument']> {
    return this.current().sendDocument(...a);
  }
  sendCallPermissionRequest(input: { to: string; text: string }): Promise<WaSent> {
    const client = this.current();
    if (!client.sendCallPermissionRequest) throw new WaError('this driver cannot send a call permission request', { code: 100, status: 0 });
    return client.sendCallPermissionRequest(input);
  }
  sendReaction(input: ReactionSend): Promise<WaSent> {
    const client = this.current();
    if (!client.sendReaction) throw new WaError('this driver cannot send a reaction', { code: 100, status: 0, unsupported: 'crm' });
    return client.sendReaction(input);
  }
  voice(): VoiceUpload | null {
    return this.current().voice?.() ?? null;
  }
  files(): FileUpload | null {
    return this.current().files?.() ?? null;
  }
  automaticOff(): boolean {
    return this.current().automaticOff?.() ?? false;
  }
  markRead(waMessageId: string): Promise<void> {
    return this.current().markRead(waMessageId);
  }
  getTemplates(): ReturnType<WhatsappClient['getTemplates']> {
    return this.current().getTemplates();
  }
  submitTemplate(...a: Parameters<WhatsappClient['submitTemplate']>): ReturnType<WhatsappClient['submitTemplate']> {
    return this.current().submitTemplate(...a);
  }
  editTemplate(...a: Parameters<NonNullable<WhatsappClient['editTemplate']>>): Promise<{ status: string }> {
    const client = this.current();
    const unsupported = lineProvider(loadEnv(), this.line) === 'evolution' ? 'evolution' : 'crm';
    if (!client.editTemplate) throw new WaError('cannot edit a template', { code: null, status: 0, unsupported });
    return client.editTemplate(...a);
  }
  uploadSample(...a: Parameters<WhatsappClient['uploadSample']>): ReturnType<WhatsappClient['uploadSample']> {
    return this.current().uploadSample(...a);
  }
  getMedia(mediaId: string): ReturnType<WhatsappClient['getMedia']> {
    return this.current().getMedia(mediaId);
  }

  private current(): WhatsappClient {
    const env = loadEnv();
    const conn = lineEnvs(env)[this.line];
    const allowed = allowedRecipients(env);
    // In memory only, compared and dropped: the token is part of the key so a new token takes effect.
    const fingerprint = JSON.stringify([conn, allowed]);
    if (this.cached?.fingerprint !== fingerprint)
      this.cached = { fingerprint, client: whatsappClient(conn, { allowed }) };
    return this.cached.client;
  }
}
