import { roomModerationRoutes as routes } from '@ab/schedule';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Route } from '@/common/http/route';
import { RecordingStarter } from './recording.starter';

/** Whether rooms can be recorded at all, so the panels can warn that recording is disabled. */
@ApiBearerAuth()
@Controller()
export class RecordingStatusController {
  constructor(private readonly starter: RecordingStarter) {}

  @Route(routes.recordingStatus)
  status() {
    return { configured: this.starter.configured };
  }
}
