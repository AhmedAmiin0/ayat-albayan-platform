import {
  staffPaperRoutes,
  type SignedUpload,
  type StaffPaper,
  type StaffPaperOpen,
  type StaffPapers,
} from '@ab/shared';
import { Header, HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StaffPaperOpening } from '@/modules/people/staff/papers/files';
import { StaffAccess, StaffFileController } from '@/modules/people/staff/records';
import { OfficePapersService } from './office-papers.service';
import { PaperDecisions } from './paper-decisions';

/** Somebody's papers for the holders of `staff.papers`; a paper is found only under its member. */
@StaffFileController()
export class StaffPapersController {
  constructor(
    private readonly access: StaffAccess,
    private readonly papers: OfficePapersService,
    private readonly decisions: PaperDecisions,
    private readonly opening: StaffPaperOpening,
  ) {}

  @Route(staffPaperRoutes.list)
  async list(
    @RouteInput() { params }: RouteInputOf<typeof staffPaperRoutes.list>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffPapers> {
    const { person } = await this.access.toRead(user, params.id);
    return this.papers.list(person);
  }

  @Route(staffPaperRoutes.uploadUrl)
  @HttpCode(200)
  async uploadUrl(
    @RouteInput() { params, body }: RouteInputOf<typeof staffPaperRoutes.uploadUrl>,
    @CurrentUser() user: AuthUser,
  ): Promise<SignedUpload> {
    const { person } = await this.access.toRead(user, params.id);
    return this.papers.slot(person.id, body);
  }

  @Route(staffPaperRoutes.add)
  async add(
    @RouteInput() { params, body }: RouteInputOf<typeof staffPaperRoutes.add>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffPaper> {
    const { person } = await this.access.toRead(user, params.id);
    return this.papers.add(person.id, body, user.id);
  }

  @Route(staffPaperRoutes.accept)
  @HttpCode(200)
  async accept(
    @RouteInput() { params, body }: RouteInputOf<typeof staffPaperRoutes.accept>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffPaper> {
    const { person } = await this.access.toRead(user, params.id);
    return this.decisions.accept({ memberId: person.id, id: params.paperId }, body, user.id);
  }

  @Route(staffPaperRoutes.remove)
  @HttpCode(204)
  async remove(
    @RouteInput() { params, query }: RouteInputOf<typeof staffPaperRoutes.remove>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    const { person } = await this.access.toRead(user, params.id);
    const ref = { memberId: person.id, id: params.paperId };
    await this.decisions.remove(ref, query.seen, user.id);
  }

  @Route(staffPaperRoutes.open)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async open(
    @RouteInput() { params }: RouteInputOf<typeof staffPaperRoutes.open>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffPaperOpen> {
    const { person } = await this.access.toRead(user, params.id);
    return this.opening.open({ memberId: person.id, id: params.paperId }, user.id);
  }
}
