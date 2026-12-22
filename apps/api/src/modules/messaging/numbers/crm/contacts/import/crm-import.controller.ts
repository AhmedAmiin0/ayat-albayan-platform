import { crmContactsImportRoutes as routes, type CrmImport } from '@ab/shared';
import { HttpCode, Res } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { attachment } from '@/modules/reporting/exports';
import { CrmContactsController } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmImportFilesService } from './crm-import-files.service';
import { CrmImportPreviewService } from './crm-import-preview.service';
import { CrmImportRunService } from './crm-import-run.service';
import { CrmImportInvalidService } from './invalid';

/** The bit of the Fastify reply a download sets (no direct `fastify` dependency). */
interface HeaderReply {
  header(name: string, value: string): unknown;
}

/** The CSV import wizard (R-LEAD-01, contacts.import only); 404 while contacts are off. */
@CrmContactsController()
export class CrmImportController {
  constructor(
    private readonly files: CrmImportFilesService,
    private readonly previews: CrmImportPreviewService,
    private readonly runs: CrmImportRunService,
    private readonly invalids: CrmImportInvalidService,
  ) {}

  @Route(routes.upload)
  @HttpCode(201)
  upload(
    @RouteInput() { body }: RouteInputOf<typeof routes.upload>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmImport> {
    return this.files.upload(body, user);
  }

  @Route(routes.preview)
  preview(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.preview>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmImport> {
    return this.previews.preview({ id: params.id, settings: body, user });
  }

  @Route(routes.run)
  @HttpCode(202)
  run(
    @RouteInput() { params }: RouteInputOf<typeof routes.run>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmImport> {
    return this.runs.run(params.id, user);
  }

  @Route(routes.one)
  one(
    @RouteInput() { params }: RouteInputOf<typeof routes.one>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmImport> {
    return this.files.one(params.id, user);
  }

  @Route(routes.invalid)
  async invalid(
    @RouteInput() { params }: RouteInputOf<typeof routes.invalid>,
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) reply: HeaderReply,
  ): Promise<string> {
    const file = await this.invalids.file(params.id, user);
    reply.header('Content-Type', 'text/csv; charset=utf-8');
    reply.header('Content-Disposition', attachment(file.filename));
    reply.header('Access-Control-Expose-Headers', 'Content-Disposition');
    return file.csv;
  }
}
