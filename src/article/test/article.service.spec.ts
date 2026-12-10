import { ArticleService } from '../article.service';

describe('ArticleService paging', () => {
  let service: ArticleService;

  const mockArticleRepository = {
    findAndCount: vi.fn(),
  };
  const mockCommentRepository = {};
  const mockUserRepository = {
    findOneOrFail: vi.fn(),
    findOne: vi.fn(),
  };
  const mockEntityManager = {};

  beforeEach(() => {
    mockArticleRepository.findAndCount.mockResolvedValue([[], 0]);
    mockUserRepository.findOneOrFail.mockResolvedValue({ id: 1 });
    service = new ArticleService(
      mockEntityManager as any,
      mockArticleRepository as any,
      mockCommentRepository as any,
      mockUserRepository as any,
    );
  });

  it('[QP-QPNEST-2-8] findAll asks the repository for limit 20 and offset 0 when the query is empty', async () => {
    await service.findAll(1, {});
    expect(mockArticleRepository.findAndCount).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ limit: 20, offset: 0 }),
    );
  });

  it('[QP-QPNEST-2-9] findFeed passes the parsed limit and offset to the repository', async () => {
    await service.findFeed({} as any, { limit: '5', offset: '10' });
    expect(mockArticleRepository.findAndCount).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ limit: 5, offset: 10 }),
    );
  });
});
