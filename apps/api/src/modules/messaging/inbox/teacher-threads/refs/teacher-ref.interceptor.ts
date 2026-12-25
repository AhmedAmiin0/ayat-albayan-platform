import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { from, map, mergeMap, type Observable } from 'rxjs';
import type { AuthUser } from '@/common/auth/verify-token';
import { httpError } from '@/common/http/errors';
import { routeOf } from '@/common/http/route';
import { ThreadRefs, type ThreadKeys } from '@/common/infra/crypto/thread-ref';
import { TeacherScopes } from '@/modules/messaging/inbox/teacher-threads/teacher-scope';
import { answerForTeacher } from './own-answer';
import { staffInput, teacherInput } from './teacher-keys';
import type { RefRequest } from './teacher-refs.types';

const onThreadRoute = (ctx: ExecutionContext): boolean =>
  ctx.getType() === 'http' && (routeOf(ctx.getHandler())?.path.startsWith('/threads') ?? false);

/**
 * Every inbox route under /threads (docs/71 Part 2, R-TCH-03, R-MSG-05): a teacher's refs become
 * phones before the pipes and the answer leaves masked (answerForTeacher), so no route needs its
 * own code. Without TEACHER_THREAD_REF_SECRET a teacher gets 503 thread_ref_secret_missing. Guards
 * run first, so a route a teacher may not use stays 403. The scope is read once per request
 * (rule 9).
 */
@Injectable()
export class TeacherRefInterceptor implements NestInterceptor {
  constructor(
    private readonly refs: ThreadRefs,
    private readonly scopes: TeacherScopes,
  ) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (!onThreadRoute(ctx)) return next.handle();
    const req = ctx.switchToHttp().getRequest<RefRequest>();
    const user = req.user;
    return user?.role === 'teacher' ? this.teacher(req, user, next) : this.staff(req, next);
  }

  private staff(req: RefRequest, next: CallHandler): Observable<unknown> {
    Object.assign(req, staffInput(req));
    return next.handle();
  }

  private teacher(req: RefRequest, user: AuthUser, next: CallHandler): Observable<unknown> {
    if (!this.refs.ready()) throw httpError(503, 'thread_ref_secret_missing');
    return from(this.keysOf(user)).pipe(
      mergeMap((keys) => {
        Object.assign(req, teacherInput(req, keys));
        return next.handle().pipe(map((body) => answerForTeacher(body, req.body, keys)));
      }),
    );
  }

  private async keysOf(user: AuthUser): Promise<ThreadKeys> {
    const scope = await this.scopes.of(user);
    return this.refs.keys(scope?.phones ?? []);
  }
}
