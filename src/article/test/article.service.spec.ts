import { HttpException, HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from '@mikro-orm/mysql';
import { getRepositoryToken } from '@mikro-orm/nestjs';
import { ArticleService } from '../article.service';
import { Article } from '../article.entity';
import { Comment } from '../comment.entity';
import { User } from '../../user/user.entity';

const ARTICLE_SLUG = 'how-to-train-1a2b3c';
const MISSING_SLUG = 'missing-slug';

const captureError = (promise: Promise<unknown>) => promise.then(() => undefined, (error: unknown) => error);

describe('ArticleService ownership', () => {
  let service: ArticleService;
  let article: any;
  let mockEntityManager: any;
  let mockArticleRepository: any;

  // alice is the author of the article; bob is another signed-in user.
  // alice is signed in as a separate object carrying the same id as the author reference.
  const alice = { id: 1, username: 'alice' } as any;
  const bob = { id: 2, username: 'bob' } as any;

  beforeEach(async () => {
    article = {
      id: 10,
      slug: ARTICLE_SLUG,
      title: 'How to train',
      description: '',
      body: '',
      author: { id: 1, username: 'alice' },
      toJSON: vi.fn(() => ({ slug: ARTICLE_SLUG })),
    };
    mockEntityManager = {
      flush: vi.fn(async () => undefined),
      assign: vi.fn((entity, data) => Object.assign(entity, data)),
    };
    mockArticleRepository = {
      findOneOrFail: vi.fn(async (where: { slug: string }) => {
        if (where.slug !== ARTICLE_SLUG) {
          throw new Error('Article not found');
        }
        return article;
      }),
      nativeDelete: vi.fn(async () => 1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ArticleService,
        { provide: EntityManager, useValue: mockEntityManager },
        { provide: getRepositoryToken(Article), useValue: mockArticleRepository },
        { provide: getRepositoryToken(Comment), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
      ],
    }).compile();

    service = module.get<ArticleService>(ArticleService);
  });

  it('[QP-QPNEST-1-1] Rejects an update from a signed-in user who is not the author', async () => {
    const error = await captureError(service.update(bob, ARTICLE_SLUG, { title: 'hacked' }));

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(HttpStatus.FORBIDDEN);
    expect((error as HttpException).getResponse()).toEqual({ message: 'Only the author can change this article.' });
    expect(mockEntityManager.flush).not.toHaveBeenCalled();
  });

  it('[QP-QPNEST-1-2] Rejects a delete from a signed-in user who is not the author', async () => {
    const error = await captureError(service.delete(bob, ARTICLE_SLUG));

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(HttpStatus.FORBIDDEN);
    expect((error as HttpException).getResponse()).toEqual({ message: 'Only the author can delete this article.' });
    expect(mockArticleRepository.nativeDelete).not.toHaveBeenCalled();
  });

  it('[QP-QPNEST-1-3] Applies an update from the author and returns the article in the response shape', async () => {
    const result = await service.update(alice, ARTICLE_SLUG, { title: 'new title' });

    expect(result).toHaveProperty('article');
    expect(mockEntityManager.flush).toHaveBeenCalled();
  });

  it('[QP-QPNEST-1-4] Deletes the article for its author and returns the number of rows removed', async () => {
    mockArticleRepository.nativeDelete.mockResolvedValueOnce(1);

    expect(await service.delete(alice, ARTICLE_SLUG)).toBe(1);
  });

  it('[QP-QPNEST-1-5] Fails an update with not-found when the slug does not exist', async () => {
    await expect(service.update(bob, MISSING_SLUG, { title: 'hacked' })).rejects.toThrow('Article not found');
    expect(mockEntityManager.flush).not.toHaveBeenCalled();
  });

  it('[QP-QPNEST-1-6] Fails a delete with not-found when the slug does not exist, rather than returning 0', async () => {
    await expect(service.delete(alice, MISSING_SLUG)).rejects.toThrow('Article not found');
  });
});
