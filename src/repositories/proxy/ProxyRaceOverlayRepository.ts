import { db } from '@/db';
import { queryProxyActivityBySlugForServer } from '@/queries/proxy/proxyQueries';

export const fetchProxyActivityIdBySlugForServer = async (serverId: number, slug: string): Promise<number | null> => {
  const { rows } = await db.query(queryProxyActivityBySlugForServer, [serverId, slug]);
  if (rows.length === 0) {
    return null;
  }

  return (rows[0] as { id: number }).id;
};