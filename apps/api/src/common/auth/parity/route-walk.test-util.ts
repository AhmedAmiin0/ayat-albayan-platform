import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { DiscoveryModule, DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { DECORATORS } from '@nestjs/swagger/dist/constants';
import { Test } from '@nestjs/testing';
import { jsonText } from '@ab/core';
import { z } from 'zod';
import { AppModule } from '@/app.module';
import { PERMISSION_RESOLVER, systemResolver } from '@/common/auth/auth.guard';
import { IS_PUBLIC, OWN_PUBLIC, PERMISSION, SIGNED_IN } from '@/common/auth/decorators';
import { routeOf as routeObjectOf } from '@/common/http/route';

/** One controller handler as the AuthGuard sees it. key = 'StudentsController.list'. */
export interface RouteAccess {
  key: string;
  /** 'GET /students/:id': the controller path joined with the handler path. */
  route: string;
  isPublic: boolean;
  /** Each source of isPublic on its own: the route object's flag, the handler's own @Public. */
  routePublic: boolean;
  ownPublic: boolean;
  signedIn: boolean;
  /** Raw metadata the guard reads: one catalog key, or the route object's list. */
  permission: unknown;
  /** Each source on its own: the handler's metadata, its class's, the route object's list. */
  handlerPermission: unknown;
  classPermission: unknown;
  routePermissions: readonly string[] | undefined;
  /** Swagger tags of the handler and its class together. */
  tags: string[];
  /** Not hidden from the OpenAPI document by @ApiExcludeController or @ApiExcludeEndpoint. */
  inDocument: boolean;
}

/**
 * 'public' | 'signed-in' | the roles @Roles admitted, sorted — the table frozen before the change.
 */
export type BeforeAccess = 'public' | 'signed-in' | string[];

const beforeTable = jsonText(
  z.record(
    z.string(),
    z.union([z.literal('public'), z.literal('signed-in'), z.array(z.string())]),
  ),
);

export function accessBefore(): Record<string, BeforeAccess> {
  return beforeTable.parse(readFileSync(join(__dirname, 'access-before.json'), 'utf8'));
}

function pathOf(target: object): string {
  const raw: unknown = Reflect.getMetadata(PATH_METADATA, target);
  const first: unknown = Array.isArray(raw) ? raw[0] : raw;
  return typeof first === 'string' ? first : '';
}

function routeOf(cls: object, handler: object): string {
  const method: unknown = Reflect.getMetadata(METHOD_METADATA, handler);
  const verb = typeof method === 'number' ? (RequestMethod[method] ?? 'GET') : 'GET';
  const parts = [pathOf(cls), pathOf(handler)].flatMap((p) => p.split('/')).filter((p) => p !== '');
  return `${verb} /${parts.join('/')}`;
}

/** The keys the guard accepts, any one of which lets a caller in: one key, a list, or none. */
export const permissionKeys = (route: Pick<RouteAccess, 'permission'>): unknown[] =>
  [route.permission ?? []].flat();

/** True when exactly this one key gates the route, whether a handler or a route object set it. */
export const isGatedBy = (route: Pick<RouteAccess, 'permission'>, key: string): boolean =>
  permissionKeys(route).join('|') === key;

const tagsSchema = z.array(z.string()).default([]);

const classOutSchema = z.tuple([z.boolean()]).optional();
const endpointOutSchema = z.object({ disable: z.boolean() }).optional();

const tagsOf = (targets: object[]): string[] =>
  targets.flatMap((t) => tagsSchema.parse(Reflect.getMetadata(DECORATORS.API_TAGS, t)));

const isClassOut = (cls: object): boolean =>
  classOutSchema.parse(Reflect.getMetadata(DECORATORS.API_EXCLUDE_CONTROLLER, cls))?.[0] === true;

const isEndpointOut = (handler: object): boolean =>
  endpointOutSchema.parse(Reflect.getMetadata(DECORATORS.API_EXCLUDE_ENDPOINT, handler))
    ?.disable === true;

type Target = Parameters<Reflector['getAllAndOverride']>[1][number];

interface Walked {
  cls: Target;
  name: string;
  handler: Target;
}

function accessOf(reflector: Reflector, { cls, name, handler }: Walked): RouteAccess {
  const targets = [handler, cls];
  return {
    key: `${cls.name}.${name}`,
    route: routeOf(cls, handler),
    isPublic: reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, targets) === true,
    routePublic: routeObjectOf(handler)?.isPublic === true,
    ownPublic: Reflect.getMetadata(OWN_PUBLIC, handler) === true,
    signedIn: reflector.getAllAndOverride<boolean | undefined>(SIGNED_IN, targets) === true,
    permission: reflector.getAllAndOverride<unknown>(PERMISSION, targets),
    handlerPermission: Reflect.getMetadata(PERMISSION, handler),
    classPermission: Reflect.getMetadata(PERMISSION, cls),
    routePermissions: routeObjectOf(handler)?.permissions,
    tags: tagsOf(targets),
    inDocument: !isClassOut(cls) && !isEndpointOut(handler),
  };
}

const routedHandler = z
  .instanceof(Function)
  .refine((fn) => Reflect.getMetadata(METHOD_METADATA, fn) !== undefined);

function controllerRoutes(
  tools: { reflector: Reflector; scanner: MetadataScanner },
  metatype: unknown,
): RouteAccess[] {
  const proto: unknown = typeof metatype === 'function' ? Reflect.get(metatype, 'prototype') : null;
  if (typeof metatype !== 'function' || !(proto instanceof Object)) return [];
  return tools.scanner.getAllMethodNames(proto).flatMap((name) => {
    const handler = routedHandler.safeParse(Reflect.get(proto, name));
    if (!handler.success) return [];
    return [accessOf(tools.reflector, { cls: metatype, name, handler: handler.data })];
  });
}

/** Boots AppModule (no network) and lists every routed handler of every controller. */
export async function walkRoutes(): Promise<RouteAccess[]> {
  const mod = await Test.createTestingModule({ imports: [AppModule, DiscoveryModule] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(systemResolver)
    .compile();
  const reflector = mod.get(Reflector);
  const scanner = new MetadataScanner();
  const out = mod
    .get(DiscoveryService)
    .getControllers()
    .flatMap((wrapper) => controllerRoutes({ reflector, scanner }, wrapper.metatype));
  await mod.close();
  return out;
}
