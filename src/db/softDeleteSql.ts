/** Shared predicates for PostgreSQL tables with {@code deleted_at} (Symfony soft delete rollout). */

export function activeRowClause(tableAlias: string): string {
  return `${tableAlias}.deleted_at IS NULL`;
}

export function activeJoinSuffix(tableAlias: string): string {
  return ` AND ${activeRowClause(tableAlias)}`;
}

export function softDeleteSetClause(): string {
  return 'deleted_at = NOW(), updated_at = NOW()';
}