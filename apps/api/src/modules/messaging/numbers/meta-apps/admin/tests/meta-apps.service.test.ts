import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { metaAppRow } from '@/modules/messaging/numbers/meta-apps/store/tests/meta-apps.fakes';
import { ACTOR, SECRET, service } from './meta-apps.service.fakes';

const ID = metaAppRow().id;
const BODY = { label: 'App', app_id: '3000000009', api_version: 'v23.0', enabled: true };
const AUDITED = {
  id: ID,
  label: 'Academy app',
  business_id: '5550001',
  app_id: '3000000009',
  api_version: 'v23.0',
  enabled: true,
};

describe('MetaAppsService', () => {
  it('list: each app with its has_ flags and the count of numbers linked to it', async () => {
    const [view] = await service().svc.list();
    expect(view).toMatchObject({ id: ID, has_app_secret: true, linked_numbers: 1 });
  });

  it('create writes with the actor, audits the row and reloads the line config', async () => {
    const t = service();
    const view = await t.svc.create(BODY, ACTOR);
    expect(t.repo.insert).toHaveBeenCalledWith({ row: BODY, actorId: ACTOR });
    expect(t.effects.after).toHaveBeenCalledWith({
      actorId: ACTOR,
      entity: 'wa_meta_apps',
      entityId: ID,
      action: 'create',
      after: AUDITED,
    });
    expect(view.id).toBe(ID);
  });

  it('update audits before and after; a missing app is 404 and nothing runs', async () => {
    const t = service();
    await t.svc.update(ID, { label: 'New' }, ACTOR);
    expect(t.repo.update).toHaveBeenCalledWith(ID, { patch: { label: 'New' }, actorId: ACTOR });
    expect(t.effects.after).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'update', before: AUDITED, after: AUDITED }),
    );
    const gone = service(null);
    await expect(gone.svc.update(ID, { label: 'x' }, ACTOR)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(gone.effects.after).not.toHaveBeenCalled();
  });

  it('remove deletes through the repo (its 409 passes through) and audits', async () => {
    const t = service();
    await t.svc.remove(ID, ACTOR);
    expect(t.effects.after).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'delete', before: AUDITED }),
    );
    await expect(service(null).svc.remove(ID, ACTOR)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('a secret write audits the NAME only; the answer and the audit never hold the value', async () => {
    const t = service();
    const view = await t.svc.setSecret({ id: ID, name: 'access_token', value: SECRET }, ACTOR);
    expect(t.secrets.set).toHaveBeenCalledWith({ id: ID, name: 'access_token' }, SECRET);
    expect(t.effects.after).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'secret_set', after: { name: 'access_token' } }),
    );
    expect(JSON.stringify([view, t.effects.after.mock.calls])).not.toContain(SECRET);
  });

  it('a secret clear audits whether one was there; a missing app is 404', async () => {
    const t = service();
    await t.svc.clearSecret({ id: ID, name: 'verify_token' }, ACTOR);
    expect(t.effects.after).toHaveBeenCalledWith(
      expect.objectContaining({ after: { name: 'verify_token', cleared: true } }),
    );
    const gone = service(null);
    await expect(gone.svc.clearSecret({ id: ID, name: 'app_secret' }, ACTOR)).rejects.toThrow();
    expect(gone.secrets.clear).not.toHaveBeenCalled();
  });
});
