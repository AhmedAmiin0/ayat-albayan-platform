import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import type { ChannelCards } from '@/modules/teaching/student-channels';
import { LessonResourceListener } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resource.listener';
import type { LessonResourcesRepo } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.repo';
import { aResource, LESSON, repoFake, RESOURCE } from './lesson-resource.builder';

const event = {
  id: RESOURCE,
  occurred_at: '2026-12-18T08:00:00.000Z',
  kind: 'lesson_resource.added' as const,
  payload: { resource_id: RESOURCE, lesson_id: LESSON },
};

const wired = () => {
  const repo = repoFake();
  const cards = { post: vi.fn(() => Promise.resolve(1)) };
  const listeners = new EventListeners();
  const listener = new LessonResourceListener(
    listeners,
    repo as unknown as LessonResourcesRepo,
    cards as unknown as ChannelCards,
  );
  listener.onModuleInit();
  return { repo, cards, run: () => listeners.handlers()['lesson_resource.added'](event) };
};

describe('lesson_resource.added → chat card', () => {
  it('posts the lesson_resource card with ids and kind only', async () => {
    const w = wired();
    await w.run();
    expect(w.cards.post).toHaveBeenCalledWith({
      lessonId: LESSON,
      card: { type: 'lesson_resource', resource_id: RESOURCE, lesson_id: LESSON, kind: 'file' },
      body: expect.any(String),
    });
  });

  it('posts once when the event is delivered twice', async () => {
    const w = wired();
    w.repo.claimCard.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await w.run();
    await w.run();
    expect(w.cards.post).toHaveBeenCalledTimes(1);
  });

  it('posts nothing for a resource deleted or gone before delivery', async () => {
    const w = wired();
    w.repo.byId.mockResolvedValueOnce(aResource().deleted().build()).mockResolvedValueOnce(null);
    await w.run();
    await w.run();
    expect(w.repo.claimCard).not.toHaveBeenCalled();
    expect(w.cards.post).not.toHaveBeenCalled();
  });

  it('gives the claim back and fails the delivery when posting fails, so the retry posts', async () => {
    const w = wired();
    w.cards.post.mockRejectedValueOnce(new Error('down'));
    await expect(w.run()).rejects.toThrow('down');
    expect(w.repo.releaseCard).toHaveBeenCalledWith(RESOURCE);
  });
});
