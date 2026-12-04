import { ArticleService, cleanTagList } from './article.service';
import type { CreateArticleDto } from './dto';

describe('cleanTagList', () => {
  it('[QP-SMNEST-8-1] Trims and lower-cases each tag', () => {
    expect(cleanTagList(['  API ', 'NestJS'])).toEqual(['api', 'nestjs']);
  });

  it('[QP-SMNEST-8-2] Removes entries that are empty after trimming', () => {
    expect(cleanTagList(['', 'API', '   '])).toEqual(['api']);
  });

  it('[QP-SMNEST-8-3] Removes repeated tags and keeps the first occurrence order', () => {
    expect(cleanTagList(['Testing', 'API', 'testing', 'nestjs'])).toEqual(['testing', 'api', 'nestjs']);
  });

  it('[QP-SMNEST-8-4] Cleans the example tag list from the request', () => {
    expect(cleanTagList(['  NestJS', 'nestjs', '', 'Testing ', 'testing', 'API'])).toEqual([
      'nestjs',
      'testing',
      'api',
    ]);
  });
});

describe('ArticleService.create', () => {
  it('[QP-SMNEST-8-5] Stores the cleaned tag list when an article is created', async () => {
    const user = { username: 'author', articles: { add: vi.fn() } };
    const em = {
      populate: vi.fn(async (entity: unknown) => (entity === user ? user : { toJSON: () => ({}) })),
      flush: vi.fn(async () => undefined),
    };
    const service = new ArticleService(em as any, {} as any, {} as any, {} as any);
    const dto: CreateArticleDto = {
      title: 'Tag cleaning',
      description: 'Cleaning tags on create',
      body: 'Body text',
      tagList: ['  NestJS', 'nestjs', '', 'Testing ', 'testing', 'API'],
    };

    await service.create(user as any, dto);

    const createdArticle = em.populate.mock.calls[1][0] as unknown as { tagList: string[] };
    expect(createdArticle.tagList).toEqual(['nestjs', 'testing', 'api']);
  });
});
