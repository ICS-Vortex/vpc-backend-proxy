import request from 'supertest';
import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '@/createApp';
import { db } from '@/db';
import { config } from '@/config';
import { proxyAuthHeader } from './setup';

const app = createApp();
const server = { id: 1, identifier: 'test-dcs-server', active: true };
beforeEach(() => {
  vi.mocked(db.query).mockReset();
  vi.mocked(db.query).mockResolvedValue({ rows: [server] } as never);
});

describe('worker credential boundary', () => {
  it('rejects server-ID-only access and plaintext requests before querying credentials', async () => {
    const headers = proxyAuthHeader();
    expect((await request(app).get('/activities/current').set('x-dcs-server', headers['x-dcs-server'])).status).toBe(403);
    expect((await request(app).get('/activities/current').set('authorization', headers.authorization)).status).toBe(403);
    expect(db.query).not.toHaveBeenCalled();
  });
  it('derives identity from a SHA-256 credential lookup and requires an active unexpired scope', async () => {
    const response = await request(app).get('/activities/current').set(proxyAuthHeader());
    expect(response.status).toBe(200);
    const [sql, params] = vi.mocked(db.query).mock.calls[0];
    expect(params).toEqual([createHash('sha256').update('vpc_' + 'a'.repeat(64)).digest('hex'), 'proxy:read']);
    expect(sql).toContain('revoked_at IS NULL');
    expect(sql).toContain('expires_at >');
    expect(sql).toContain('c.scopes::jsonb ? $2');
    expect(sql).toContain('s.deleted_at IS NULL');
  });
  it('rejects impersonation using the compatibility identity header', async () => {
    const response = await request(app).get('/activities/current').set({ ...proxyAuthHeader(), 'x-dcs-server': Buffer.from('another-server').toString('base64') });
    expect(response.status).toBe(403);
  });
  it('rejects missing, revoked or expired credential records', async () => {
    vi.mocked(db.query).mockResolvedValue({ rows: [] } as never);
    expect((await request(app).get('/activities/current').set(proxyAuthHeader())).status).toBe(403);
  });
  it('requires a write scope for mutation routes', async () => {
    vi.mocked(db.query).mockResolvedValue({ rows: [] } as never);
    expect((await request(app).post('/race/overlay/test/live').set(proxyAuthHeader()).send({})).status).toBe(403);
    expect(vi.mocked(db.query).mock.calls[0][1]).toEqual([expect.any(String), 'proxy:write']);
  });
  it('does not accept forwarded TLS from an untrusted peer', async () => {
    const previous = config.server.trustedProxies;
    config.server.trustedProxies = [];
    const untrustedApp = createApp();
    config.server.trustedProxies = previous;
    expect((await request(untrustedApp).get('/activities/current').set(proxyAuthHeader())).status).toBe(403);
    expect(db.query).not.toHaveBeenCalled();
  });
});
