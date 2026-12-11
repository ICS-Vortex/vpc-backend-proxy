import { describe, expect, it } from 'vitest';
import * as queries from '@/queries/proxy/proxySeriesQueries';

describe('championship read boundary', () => {
  it('does not mutate or expose soft-deleted championship data', () => {
    for (const sql of Object.values(queries)) {
      expect(sql).toContain('deleted_at IS NULL');
      expect(sql).not.toMatch(/\b(UPDATE|INSERT|DELETE)\b/i);
    }
  });
});
