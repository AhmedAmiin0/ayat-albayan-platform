import type { StorageService } from '@/common/storage/storage.service';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import type { WaSent, WhatsappClient } from '@/modules/messaging/whatsapp/whatsapp.types';

/** One chat file's send: the row and its stored path, the line's client, the signed link maker. */
export interface MediaAt {
  row: DueMessage;
  path: string;
  client: WhatsappClient;
  storage: StorageService;
  link: (path: string) => Promise<string>;
}

/** A send by uploaded media id and what goes instead when that cannot go. */
export interface ByIdSteps {
  /** The media id; nobody is messaged yet. */
  upload(): Promise<string>;
  send(id: string): Promise<WaSent>;
  instead(cause: unknown): Promise<WaSent>;
}
