/**
 * Meta de paginação retornada em todas as respostas de lista.
 */
export class PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

/**
 * Wrapper de resposta paginada.
 * Todos os endpoints de lista retornam { data: T[], meta: PaginationMeta }
 */
export class PaginationResponse<T> {
  data: T[];
  meta: PaginationMeta;
}
