import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';

/** Which public route: GET /join/:token, GET /meet/:token or GET /report-link/legacy/*. */
const linkRouteSchema = z.enum(['join', 'meet', 'legacy']);
type LinkRoute = z.infer<typeof linkRouteSchema>;

/**
 * Per IP and minute. The legacy bridge is tighter: its old Apps Script shape is not signed (a
 * student code and a teacher's name), so guessing is slowed; a teacher opens it once or twice.
 */
const PER_IP = z
  .record(linkRouteSchema, z.number())
  .readonly()
  .decode({ join: 60, meet: 60, legacy: 10 });

/**
 * The limit of the teacher's public link routes (like GET /r/:code): PER_IP a minute per IP and
 * route, 20 per IP and link, shared by every API copy. 429 too_many_requests. Buckets are digests.
 */
@Injectable()
export class LessonLinksLimit {
  constructor(private readonly limits: RateLimitRepo) {}

  check(route: LinkRoute, req: { ip: string; link: string }): Promise<void> {
    const buckets = [
      { key: `teacher-${route}:ip:${req.ip}`, max: PER_IP[route] },
      { key: `teacher-${route}:link:${req.ip}|${req.link}`, max: 20 },
    ];
    return this.limits.takeOrThrow({ buckets, windowMs: 60_000 });
  }
}
