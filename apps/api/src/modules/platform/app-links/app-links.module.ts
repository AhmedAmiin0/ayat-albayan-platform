import { Module } from '@nestjs/common';
import { AppLinksController } from './app-links.controller';

/** GET /.well-known/assetlinks.json for api.ayatalbayan.com (docs/72 Part 6). */
@Module({ controllers: [AppLinksController] })
export class AppLinksModule {}
