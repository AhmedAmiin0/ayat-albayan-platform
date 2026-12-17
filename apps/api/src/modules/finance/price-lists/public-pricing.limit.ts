import { Injectable } from '@nestjs/common';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';

/**
 * GET /public/pricing's limit: the website's server and CDN read it about once a minute, so 60 a
 * minute per IP stops only a scraper. Shared by every API copy; 429 too_many_requests.
 */
@Injectable()
export class PublicPricingLimit {
  constructor(private readonly limits: RateLimitRepo) {}

  check(ip: string): Promise<void> {
    const buckets = [{ key: `public-pricing:ip:${ip}`, max: 60 }];
    return this.limits.takeOrThrow({ buckets, windowMs: 60_000 });
  }
}
