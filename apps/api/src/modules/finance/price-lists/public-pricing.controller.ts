import { publicPricingOf, publicPricingRoutes as routes, type PublicPricing } from '@ab/shared';
import { Controller, Ip, Res } from '@nestjs/common';
import { z } from 'zod';
import { Route } from '@/common/http/route';
import { ZodHeaders } from '@/common/http/zod-inputs';
import { PriceTables } from './price-tables';
import { PublicPricingLimit } from './public-pricing.limit';

/** The bit of the Fastify reply used here (no direct `fastify` dependency). */
interface CacheReply {
  header(name: string, value: string): unknown;
  status(code: number): unknown;
}

/** CDNs may serve a stale list for ten minutes while they refetch: prices change rarely. */
const CACHE = 'public, max-age=60, s-maxage=60, stale-while-revalidate=600';

const conditional = z.object({ 'if-none-match': z.string().optional() });

/** The website's current prices (docs/71 Part 4): no login, throttled, ETag = the version. */
@Controller()
export class PublicPricingController {
  constructor(
    private readonly tables: PriceTables,
    private readonly limit: PublicPricingLimit,
  ) {}

  @Route(routes.current)
  async current(
    @Ip() ip: string,
    @ZodHeaders(conditional) headers: z.output<typeof conditional>,
    @Res({ passthrough: true }) reply: CacheReply,
  ): Promise<PublicPricing | undefined> {
    await this.limit.check(ip);
    const row = await this.tables.current();
    const etag = `"${row.version}"`;
    reply.header('Cache-Control', CACHE);
    reply.header('ETag', etag);
    if (headers['if-none-match'] === etag) {
      reply.status(304);
      return undefined;
    }
    return publicPricingOf(row);
  }
}
