import { HttpException, HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from '@mikro-orm/mysql';
import { getRepositoryToken } from '@mikro-orm/nestjs';
import { ArticleController } from '../article.controller';
import { ArticleService } from '../article.service';
import { Article } from '../article.entity';
import { Comment } from '../comment.entity';
import { User } from '../../user/user.entity';

const ARTICLE_SLUG = 'how-to-train-1a2b3c';

const captureError = (promise: Promise<unknown>) => promise.then(() => undefined, (error: unknown) => error);

describe('ArticleController ownership', () => {
  let controller: ArticleController;
  let mockEntityManager: any;
  let mockArticleRepository: any;

  // alice wrote the article; bob is signed in and is not its author.
  const bob = { id: 2, username: 'bob' } as any;

  beforeEach(async () => {
    mockEntityManager = {
      flush: vi.fn(async () => undefined),
      assign: vi.fn((entity, data) => Object.assign(entity, data)),
    };
    mockArticleRepository = {
      findOneOrFail: vi.fn(async (where: { slug: string }) => {
        if (where.slug !== ARTICLE_SLUG) {
          throw new Error('Article not found');
        }
        return {
          id: 10,
          slug: ARTICLE_SLUG,
          title: 'How to train',
          author: { id: 1, username: 'alice' },
          toJSON: vi.fn(() => ({ slug: ARTICLE_SLUG })),
        };
      }),
      nativeDelete: vi.fn(async () => 1),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ArticleController],
      providers: [
        ArticleService,
        { provide: EntityManager, useValue: mockEntityManager },
        { provide: getRepositoryToken(Article), useValue: mockArticleRepository },
        { provide: getRepositoryToken(Comment), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
      ],
    }).compile();

    controller = module.get<ArticleController>(ArticleController);
  });

  it('[QP-QPNEST-1-7] Answers a non-author DELETE request with the author-only 403 through the controller', async () => {
    const error = await captureError(controller.delete(bob, { slug: ARTICLE_SLUG }));

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(HttpStatus.FORBIDDEN);
    expect((error as HttpException).getResponse()).toEqual({ message: 'Only the author can delete this article.' });
    expect(mockArticleRepository.nativeDelete).not.toHaveBeenCalled();
  });
});
