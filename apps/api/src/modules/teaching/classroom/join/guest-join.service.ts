import {
  familyGuestJoinSchema,
  guestJoinSchema,
  joinWindow,
  type RoomJoinResult,
} from '@ab/schedule';
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { parseOrThrow } from '@/common/http/http';
import { ClassroomRepo, type JoinLinkRow } from '@/modules/teaching/classroom/classroom.repo';
import type { EngineAware } from '@/modules/teaching/classroom/engines/client-engines.types';
import {
  assertLessonHeld,
  assertNotEnded,
  assertStudentWindow,
  assertWindowOpen,
} from './join-gate';
import { PublicJoinLimit } from './join-limit';
import { JoinLinkResolver, tokenKind } from '@/modules/teaching/classroom/join/family-link/join-link.resolver';
import { linkStudentOf } from '@/modules/teaching/classroom/live/max-duration/kept-rooms';
import type { RoomPerson } from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';
import { RoomAdmission } from './room-admission';

/** The body by token kind: only the family app's signed link may leave the name out. */
const BODY = { random: guestJoinSchema, family: familyGuestJoinSchema, none: guestJoinSchema } as const;

/**
 * A link of a student, its own or one staff sent for them, is the student's side: held to the
 * lesson window (docs/72 Part 7 item 3), or after the end back while the teacher is inside.
 */
const noLessonCheck: typeof assertStudentWindow = () => Promise.resolve();
const lessonCheckOf = (link: JoinLinkRow) =>
  linkStudentOf(link) === null ? noLessonCheck : assertStudentWindow;

/** Who the link is: itself, and the student it is for. */
const personOf = (link: JoinLinkRow): RoomPerson => ({
  join_link_id: link.id,
  student_id: linkStudentOf(link),
});

interface LinkJoin extends EngineAware {
  linkToken: string;
  ip: string;
  body: unknown;
}

const MS = 1000;
const ONE_DAY_S = 86_400;

/**
 * POST /public/join/:linkToken (no login): the token in the path is the whole credential, a random
 * link token or the family app's signed one (JoinLinkResolver). A fresh identity per call, so the
 * same link opened by two people (or two windows) never kicks anyone.
 * The link lives as long as its lesson's room: the lesson's CURRENT window decides (a lesson moved
 * later keeps its link, the stored expires_at was the old time's), a revoked row is refused 410
 * link_expired, a cancelled or moved-away lesson 410 join_closed, an ended one 410 lesson_ended.
 * A removed link is refused 403 removed_from_room. The family app's signed link may come without a
 * name: it enters with its student's (the page asks none).
 */
@Injectable()
export class GuestJoinService {
  constructor(
    private readonly queries: ClassroomRepo,
    private readonly limit: PublicJoinLimit,
    private readonly admission: RoomAdmission,
    @Inject(JoinLinkResolver) private readonly links: JoinLinkResolver,
  ) {}

  /** 404 link_invalid, 410 link_expired / join_closed / lesson_ended, 403 outside_lesson_window / join_not_open_yet / removed_from_room, 429, 400, 503. */
  async join(input: LinkJoin, now = new Date()): Promise<RoomJoinResult> {
    this.limit.assert({ ip: input.ip, token: input.linkToken }, now.getTime());
    this.admission.livekit();
    const typed = parseOrThrow(BODY[tokenKind(input.linkToken)], input.body).name;
    const link = await this.links.resolve(input.linkToken, now);
    if (!link) throw notFound('link_invalid');
    if (link.revoked_at) throw new HttpException({ code: 'link_expired', message: 'link_expired' }, HttpStatus.GONE);
    const lesson = await this.queries.lesson(link.lesson_id);
    if (!lesson) throw notFound('link_invalid');
    assertLessonHeld(lesson);
    assertNotEnded(lesson, now);
    const win = await this.queries.joinWindow();
    const who = personOf(link);
    await lessonCheckOf(link)({ lesson, now, win, rooms: this.admission, who });
    assertWindowOpen(lesson, now, win);
    const closesS = Math.floor(Date.parse(joinWindow(lesson, now, win).closes_at) / MS) - Math.floor(now.getTime() / MS);
    const ttlSeconds = Math.min(closesS, ONE_DAY_S);
    const name = typed ?? (await this.studentName(link, input.body));
    const principal = { joinLinkId: link.id };
    const { engines } = input;
    return this.admission.admit({ lessonId: lesson.id, role: 'guest', name, principal, ttlSeconds, engines }, now);
  }

  /** A family link without a typed name: its student's; none known → the usual 400. */
  private async studentName(link: JoinLinkRow, body: unknown): Promise<string> {
    return (await this.links.studentName(link)) ?? parseOrThrow(guestJoinSchema, body).name;
  }
}
