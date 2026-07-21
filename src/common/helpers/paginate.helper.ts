import {
  PaginationMeta,
  PaginationResponse,
} from '../dto/pagination-response.dto';

/**
 * Helper genérico para paginação com Prisma.
 *
 * @example
 * const result = await paginate(
 *   this.prisma.user,
 *   { role: 'OPERADOR' },
 *   { createdAt: 'desc' },
 *   query.page,
 *   query.limit
 * );
 * return result; // { data: User[], meta: PaginationMeta }
 */
export async function paginate<T>(
  model: {
    findMany: (args: any) => Promise<T[]>;
    count: (args: any) => Promise<number>;
  },
  where: Record<string, any> = {},
  orderBy: Record<string, any> = { createdAt: 'desc' },
  page: number = 1,
  limit: number = 20,
  include?: Record<string, any>,
  select?: Record<string, any>,
): Promise<PaginationResponse<T>> {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));
  const skip = (safePage - 1) * safeLimit;

  const [data, total] = await Promise.all([
    model.findMany({ where, orderBy, skip, take: safeLimit, include, select }),
    model.count({ where }),
  ]);

  const pages = Math.ceil(total / safeLimit);
  const meta: PaginationMeta = {
    page: safePage,
    limit: safeLimit,
    total,
    pages,
    hasNext: safePage < pages,
    hasPrevious: safePage > 1,
  };

  return { data, meta };
}

/**
 * Constrói cláusula OR de busca textual para campos String.
 */
export function buildSearchWhere(
  search: string | undefined,
  fields: string[],
): object | undefined {
  if (!search?.trim()) return undefined;
  const term = search.trim();
  return {
    OR: fields.map((field) => ({
      [field]: { contains: term, mode: 'insensitive' },
    })),
  };
}
