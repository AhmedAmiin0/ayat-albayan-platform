import { Injectable } from '@nestjs/common';
import type { PriceListRow } from './price-lists.types';

/** The price table every price is read from: the newest published version (docs/71 Part 4). */
@Injectable()
export class PriceTables {
  current(): Promise<PriceListRow> {
    return Promise.reject(new Error('not wired'));
  }
}
