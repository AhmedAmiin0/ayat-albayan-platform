import {
  myPaperRoutes,
  type SignedUpload,
  type StaffPaper,
  type StaffPaperOpen,
  type StaffPapers,
} from '@ab/shared';
import { Header, HttpCode } from '@nestjs/common';
import { CurrentUser, SignedIn } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StaffPaperFiles, StaffPaperOpening } from '@/modules/people/staff/papers/files';
import { StaffAccess, StaffFileController } from '@/modules/people/staff/records';
import { OwnPapersService } from './own-papers.service';

/** The signed-in person's own papers; whose they are comes from the login, never the request. */
@StaffFileController()
export class MyPapersController {
  constructor(
    private readonly access: StaffAccess,
    private readonly papers: OwnPapersService,
    private readonly files: StaffPaperFiles,
    private readonly opening: StaffPaperOpening,
  ) {}

  @Route(myPaperRoutes.list)
  @SignedIn()
  async list(@CurrentUser() user: AuthUser): Promise<StaffPapers> {
    return this.papers.list(await this.access.own(user));
  }

  @Route(myPaperRoutes.uploadUrl)
  @SignedIn()
  @HttpCode(200)
  async uploadUrl(
    @RouteInput() { body }: RouteInputOf<typeof myPaperRoutes.uploadUrl>,
    @CurrentUser() user: AuthUser,
  ): Promise<SignedUpload> {
    const { id } = await this.access.own(user);
    return this.files.slot(id, body);
  }

  @Route(myPaperRoutes.add)
  @SignedIn()
  async add(
    @RouteInput() { body }: RouteInputOf<typeof myPaperRoutes.add>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffPaper> {
    const { id } = await this.access.own(user);
    return this.papers.send(id, body, user.id);
  }

  @Route(myPaperRoutes.open)
  @SignedIn()
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async open(
    @RouteInput() { params }: RouteInputOf<typeof myPaperRoutes.open>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffPaperOpen> {
    const { id: memberId } = await this.access.own(user);
    return this.opening.open({ memberId, id: params.paperId }, user.id);
  }
}
