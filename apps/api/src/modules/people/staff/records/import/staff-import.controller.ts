import { staffRoutes, type StaffCandidates, type StaffImportResult } from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StaffFileController } from '@/modules/people/staff/records/access';
import { StaffImportService } from './staff-import.service';

@StaffFileController()
export class StaffImportController {
  constructor(private readonly imports: StaffImportService) {}

  @Route(staffRoutes.candidates)
  candidates(): Promise<StaffCandidates> {
    return this.imports.candidates();
  }

  @Route(staffRoutes.import)
  importPeople(
    @RouteInput() { body }: RouteInputOf<typeof staffRoutes.import>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffImportResult> {
    return this.imports.add(body, user.id);
  }
}
