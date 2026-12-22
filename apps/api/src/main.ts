import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { corsOptions } from './common/http/cors';
import { ResponseCheckInterceptor } from './common/http/returns';
import { registerClientUsage } from './common/telemetry/client-usage/client-usage.hook';
import { ClientUsageService } from './common/telemetry/client-usage/client-usage.service';
import { apiErrorReporter } from './common/infra/http/error-report';
import { registerRequestId, ReportingLogger, requestIdOptions } from './common/telemetry/request-id';
import { loadEnv } from './config/env/env';
import { appRole, servesPublicHttp, trustProxyHops } from './config/role/app-role';
import { enableDrain } from './config/role/drain';
import { registerImportBodyLimit } from './modules/messaging/numbers';
import { registerRoleHttp } from './modules/platform/process-role';
import { registerLivekitWebhookParser } from './modules/teaching/classroom/livekit/livekit-webhook.controller';
import { setupOpenApi } from './openapi';

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const role = appRole();
  // trustProxy: the proxies in front (TRUST_PROXY_HOPS: 1 = the host Caddy, 2 = it + deploy/staging's load
  // balancer) are trusted, so req.ip is the visitor, not a client-sent X-Forwarded-For (the rate limits key on it).
  // rawBody: the WhatsApp webhook checks X-Hub-Signature-256 over the exact bytes Meta sent
  // (req.rawBody); re-serialised JSON would not match (docs/12 §3).
  // Request ids (docs/09 «Logs»): a sane incoming X-Request-Id or a new UUID; every log line of the
  // request carries it and the answer sends it back. Error lines also go to SENTRY_DSN when set.
  const adapter = new FastifyAdapter({ trustProxy: trustProxyHops(), ...requestIdOptions() });
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    rawBody: true,
    logger: new ReportingLogger(apiErrorReporter(process.env)),
  });
  registerRequestId(app);
  // Off in production: e2e sets API_CHECK_RESPONSES=1 so every declared answer is checked.
  app.useGlobalInterceptors(ResponseCheckInterceptor.fromEnv());
  // APP_ROLE (docs/09): the worker answers /health and its kick route only; the API copies never /internal.
  registerRoleHttp(app, role);
  // LiveKit posts application/webhook+json (POST /livekit/webhook), kept as raw bytes for its signature.
  registerLivekitWebhookParser(app);
  // The contacts' CSV upload carries up to 5 MB as base64, over Fastify's 1 MiB default.
  registerImportBodyLimit(app);
  // X-AB-Client hits per route × build (docs/26 §2f). No allowedHeaders below: @fastify/cors reflects the request's headers.
  registerClientUsage(app, app.get(ClientUsageService));
  app.enableCors(corsOptions(env.WEB_ORIGIN));
  if (servesPublicHttp(role)) setupOpenApi(app);
  // SIGTERM: leave the load balancer, then close (docs/09 «Draining a copy»).
  enableDrain(app, role);
  await app.listen(env.PORT, '0.0.0.0');
}

void bootstrap();
