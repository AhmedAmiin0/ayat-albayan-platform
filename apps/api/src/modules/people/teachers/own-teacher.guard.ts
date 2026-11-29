import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { TeachersRepo } from './teachers.repo';

interface TeacherRequest {
  user?: AuthUser;
  params: Record<string, string | undefined>;
}

/**
 * Admin: any teacher. Teacher: only the row whose profile_id is their own (`:id` must match).
 * DB is the service role and bypasses RLS, so this mirrors `my_teacher_id()` (rule 9). R-TCH-02.
 */
@Injectable()
export class OwnTeacherGuard implements CanActivate {
  constructor(private readonly teachers: TeachersRepo) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<TeacherRequest>();
    if (req.user?.role === 'admin') return true;
    if (await this.isOwnRow(req)) return true;
    throw new ForbiddenException();
  }

  private async isOwnRow(req: TeacherRequest): Promise<boolean> {
    const { user } = req;
    const id = req.params.id;
    if (user?.role !== 'teacher' || !id) return false;
    return (await this.teachers.idByProfile(user.id)) === id;
  }
}
