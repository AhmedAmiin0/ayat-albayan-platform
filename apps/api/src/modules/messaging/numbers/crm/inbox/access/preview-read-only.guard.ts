import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { forbidden } from '@/common/http/errors';

const previewMarker = z.looseObject({ as: z.unknown().optional() }).catch({});

const marksPreview = (query: unknown): boolean => previewMarker.parse(query).as !== undefined;

/** «معاينة كـ» writes nothing: a write carrying the preview marker `?as=` is refused. */
@Injectable()
export class PreviewReadOnlyGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<{ method: string; query: unknown }>();
    if (req.method !== 'GET' && marksPreview(req.query)) throw forbidden('preview_read_only');
    return true;
  }
}
