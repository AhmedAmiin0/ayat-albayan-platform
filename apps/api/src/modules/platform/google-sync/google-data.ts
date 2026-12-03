import { Injectable } from '@nestjs/common';
import { GoogleAccountRepo } from './oauth/google-account.repo';
import { GoogleItemsRepo } from './sync/google-items.repo';
import { GoogleSettings } from './google-settings';

/**
 * The sync's own tables: the account row, its settings and the outbox (max 3 constructor params,
 * rule 2).
 */
@Injectable()
export class GoogleData {
  constructor(
    readonly account: GoogleAccountRepo,
    readonly settings: GoogleSettings,
    readonly items: GoogleItemsRepo,
  ) {}
}
