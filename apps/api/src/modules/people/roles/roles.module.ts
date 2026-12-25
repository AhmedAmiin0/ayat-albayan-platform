import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/platform/hr-gate';
import { RolesController, StaffUsersController } from './roles.controller';
import { RolesRepo } from './roles.repo';
import { RolesService } from './roles.service';
import { StaffRights } from './roles.staff-rights';
import { ROLE_STORE } from './roles.store';

/** Dynamic roles and permissions. PermissionCache comes from AuthModule. */
@Module({
  imports: [HrGateModule],
  controllers: [RolesController, StaffUsersController],
  providers: [RolesService, StaffRights, { provide: ROLE_STORE, useClass: RolesRepo }],
  exports: [ROLE_STORE],
})
export class RolesModule {}
