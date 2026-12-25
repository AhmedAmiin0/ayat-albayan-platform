import type { CrmAnswerSettings } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';

/** The provider key from the integrations page (Vault) or env; only whether it is set ever leaves here. */
@Injectable()
export class AnswersKey {
  read(): string | undefined {
    return loadEnv().ANSWERS_API_KEY;
  }

  state(): CrmAnswerSettings['key'] {
    return this.read() ? 'saved' : 'missing';
  }
}
