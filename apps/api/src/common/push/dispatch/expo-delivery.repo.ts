import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { expoDeliver } from '@/common/push/expo/expo-deliver';

type Delivery = Omit<Parameters<typeof expoDeliver>[0], 'db'>;

/** Holds the database client an app push records its tickets and dead tokens through. */
@Injectable()
export class ExpoDeliveryRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  deliver(d: Delivery): Promise<void> {
    return expoDeliver({ ...d, db: this.db });
  }
}
