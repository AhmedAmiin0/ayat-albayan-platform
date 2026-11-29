import { Inject, Injectable } from '@nestjs/common';
import { PortalScopes } from '@/modules/people/portal';
import { TeachersRepo } from '@/modules/people/teachers';
import { FamilyChatSettings } from './settings';

/** ChannelAccess's people lookups and the family chat switch, grouped (max-params). */
@Injectable()
export class AccessDeps {
  constructor(
    @Inject(TeachersRepo) readonly teachers: TeachersRepo,
    @Inject(PortalScopes) readonly portal: PortalScopes,
    @Inject(FamilyChatSettings) readonly familyChat: FamilyChatSettings,
  ) {}
}
