import { describe, expect, it } from 'vitest';
import { agoraRoomRoutes as routes } from '..';

const PERSON = {
  uid: 1_234_567,
  screen_uid: 7_654_321,
  identity: 'teacher-0123456789ab',
  name: 'أ. مريم',
  role: 'teacher',
  share_allowed: true,
  screen_kind: null,
};

describe('agoraRoomRoutes (docs/81 §2)', () => {
  it.each([
    ['people', '/public/classroom/agora/people'],
    ['token', '/public/classroom/agora/token'],
    ['screen', '/public/classroom/agora/screen'],
  ] as const)('%s is a public POST with the pass in its body', (name, path) => {
    const route = routes[name];
    expect(`${route.method} ${route.path}`).toBe(`POST ${path}`);
    expect(route.isPublic).toBe(true);
    expect(route).not.toHaveProperty('permissions');
    expect(route.tags).toEqual(['classroom']);
    expect(route.body.safeParse({}).success).toBe(false);
  });

  it('takes any pass text, so a bad one is answered by the api as its own 401', () => {
    expect(routes.people.body.parse({ pass: 'x.y' })).toEqual({ pass: 'x.y' });
    expect(routes.token.body.safeParse({ pass: '' }).success).toBe(true);
    expect(routes.token.body.safeParse({ pass: 'x'.repeat(2001) }).success).toBe(false);
  });

  it('people answers each seat, with or without a screen', () => {
    const board = { ...PERSON, screen_kind: 'board' };
    const people = { people: [PERSON, board] };
    expect(routes.people.response.parse(people)).toEqual(people);
  });

  it.each([
    ['a role the room does not know', { role: 'boss' }],
    ['a screen kind the room does not know', { screen_kind: 'window' }],
    ['a uid of 0, which Agora reads as «choose one»', { uid: 0 }],
    ['a uid past 31 bits', { screen_uid: 2 ** 31 }],
  ])('refuses %s', (_, wrong) => {
    const people = [{ ...PERSON, ...wrong }];
    expect(routes.people.response.safeParse({ people }).success).toBe(false);
  });

  it('screen asks for one of the two kinds and answers the seat’s own screen uid', () => {
    const { body, response } = routes.screen;
    expect(body.parse({ pass: 'p', kind: 'screen' }).kind).toBe('screen');
    expect(body.parse({ pass: 'p', kind: 'board' }).kind).toBe('board');
    expect(body.safeParse({ pass: 'p', kind: 'window' }).success).toBe(false);
    expect(response.parse({ token: 't', uid: 9 })).toEqual({ token: 't', uid: 9 });
    expect(routes.token.response.parse({ token: 't' })).toEqual({ token: 't' });
  });
});
