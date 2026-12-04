import { describe, expect, it } from 'vitest';
import { routeLines } from '@/route-map/route-map.test-util';
import {
  OneItemList,
  OwnPublic,
  RoutePublic,
  RoutePublicSignedIn,
  SingleKey,
  TwoItemList,
} from '@/route-map/tests/fixtures';

const lineOf = (cls: { name: string; prototype: object }): string =>
  routeLines([cls])[0]?.replace(`${cls.name}.`, 'X.') ?? '';

describe('route map access column', () => {
  it('prints a one-item list exactly as the single key it replaces', () => {
    expect(lineOf(OneItemList)).toBe(lineOf(SingleKey));
    expect(lineOf(SingleKey)).toBe('GET /probe/x access=students.read guards=- code=- X.handle');
  });

  it('joins several keys with | in the order the route lists them', () => {
    expect(lineOf(TwoItemList)).toBe('GET /probe/x access=b.write|a.read guards=- code=- X.handle');
  });

  it("prints a route object's isPublic exactly as the @Public it replaces", () => {
    expect(lineOf(RoutePublic)).toBe(lineOf(OwnPublic));
    expect(lineOf(RoutePublic)).toBe('GET /probe/x access=public guards=- code=- X.handle');
  });

  it('keeps printing public+signed-in for a public route that is also signed-in', () => {
    const line = 'GET /probe/x access=public+signed-in guards=- code=- X.handle';
    expect(lineOf(RoutePublicSignedIn)).toBe(line);
  });
});
