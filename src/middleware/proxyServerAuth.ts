import { db } from '@/db';
import { DCS_SERVER_HEADER } from '@/constants/dcsHeaders';
import { createHash } from 'node:crypto';
import { captureException } from '@/observability/sentry';
import { getRequestPath, getRequestRoute } from '@/observability/runtimeLogger';
import type { NextFunction, Request, Response } from 'express';

export type ProxyServerContext = {
  id: number;
  identifier: string;
  active: boolean;
};

const queryCredentialServer = `
SELECT s.id, s.identifier, s.active
FROM server_worker_credentials c
JOIN servers s ON s.id = c.server_id
WHERE c.token_hash = $1
  AND c.scopes::jsonb ? $2
  AND c.revoked_at IS NULL
  AND c.expires_at > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
  AND s.active = TRUE AND s.deleted_at IS NULL
LIMIT 1
`;

export const resolveProxyServer = async (req: Request): Promise<ProxyServerContext | null> => {
  // Express honors forwarded TLS only from the explicitly configured proxy networks.
  if (!req.secure) return null;
  const match = /^Bearer (vpc_[a-f0-9]{64})$/.exec(req.header('authorization') || '');
  if (!match?.[1]) return null;
  const scope = req.method === 'GET' || req.method === 'HEAD' ? 'proxy:read' : 'proxy:write';
  const digest = createHash('sha256').update(match[1]).digest('hex');
  const { rows } = await db.query(queryCredentialServer, [digest, scope]);
  if (rows.length !== 1) return null;
  const row = rows[0] as ProxyServerContext;
  if (!row.active) return null;

  // Compatibility identity is a consistency check, never authentication.
  const identity = req.header(DCS_SERVER_HEADER);
  if (identity !== undefined && identity !== Buffer.from(row.identifier, 'utf8').toString('base64')) return null;
  return { id: row.id, identifier: row.identifier, active: row.active };
};

export const requireProxyServer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const server = await resolveProxyServer(req);
    if (!server) {
      return res.status(403).json([]);
    }

    req.proxyServer = server;
    return next();
  } catch (error) {
    captureException(error, {
      method: req.method,
      route: getRequestRoute(req),
      path: getRequestPath(req),
      statusCode: 403,
      component: 'auth',
      eventType: 'proxy_server_auth',
    });
    return res.status(403).json([]);
  }
};
