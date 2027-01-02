import type { RenewalPreview } from '@ab/shared';
import { Injectable } from '@nestjs/common';

/** What an admin reads before the rule is switched on. It writes nothing. */
@Injectable()
export class RenewalPreviewService {
  preview(_now?: Date): Promise<RenewalPreview> {
    throw new Error('RenewalPreviewService is not built');
  }
}
