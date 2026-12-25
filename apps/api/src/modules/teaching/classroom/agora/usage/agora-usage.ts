import { Injectable } from '@nestjs/common';
import type { AgoraMonth } from './agora-usage.types';

/** The hours used on Agora, from its own notifications (docs/81 §1). */
@Injectable()
export class AgoraUsage {
  read(): Promise<AgoraMonth> {
    return Promise.reject(new Error('agora usage: not built yet'));
  }
}
