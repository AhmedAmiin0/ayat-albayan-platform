import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { hmacSha256Hex } from '@/common/infra/crypto/hmac';
import { safeEqual } from '@/common/infra/crypto/safe-equal';
import {
  AGORA_CONFIG,
  agoraConfigOf,
  type AgoraConfigSource,
} from '@/modules/teaching/classroom/agora/agora.config';
import { noticeOf } from './agora-notice.schemas';
import type { AgoraPost, AgoraWebhookAnswer } from './agora-notice.types';
import { AgoraNotices } from './agora-notices.service';

/**
 * 401 unless Agora signed it with this project's secret. Anything it did sign gets a 200, unless
 * its hours could not be stored: Agora sends that one again.
 */
@Injectable()
export class AgoraWebhookService {
  constructor(
    @Inject(AGORA_CONFIG) private readonly source: AgoraConfigSource,
    @Inject(AgoraNotices) private readonly notices: Pick<AgoraNotices, 'take'>,
  ) {}

  async receive(post: AgoraPost, now: Date): Promise<AgoraWebhookAnswer> {
    if (!this.isSigned(post)) throw new UnauthorizedException();
    const notice = noticeOf(post.body);
    if (notice) await this.notices.take(notice, now);
    return { received: true };
  }

  /** Agora-Signature-V2: hex HMAC-SHA256 of the exact bytes. */
  private isSigned({ rawBody, signature = '' }: AgoraPost): boolean {
    const config = agoraConfigOf(this.source);
    if (!config || !rawBody) return false;
    return safeEqual(signature, hmacSha256Hex(config.webhookSecret, [rawBody]));
  }
}
