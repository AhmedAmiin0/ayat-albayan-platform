import { Module } from '@nestjs/common';
import { PriceTables } from './price-tables.service';

@Module({ providers: [PriceTables], exports: [PriceTables] })
export class PriceListsModule {}
