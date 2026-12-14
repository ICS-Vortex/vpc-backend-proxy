import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '@/createApp';
import { fetchProxyPilotRights } from '@/repositories/proxy/ProxyRepository';
import { proxyAuthHeader } from './setup';

const app = createApp();
const ucid = 'a'.repeat(32);
beforeEach(() => { vi.mocked(fetchProxyPilotRights).mockReset(); });
describe('legacy pilot rights through the authenticated relay', () => {
  it.each([ucid, Buffer.from(ucid).toString('base64')])('accepts a validated pilot identity %s', async supplied => {
    vi.mocked(fetchProxyPilotRights).mockResolvedValue({ roles: ['ROLE_ADMIN'], banned: false } as never);
    const response = await request(app).get('/rights/list').set(proxyAuthHeader()).set('X-DCS-UCID', supplied);
    expect(response.status).toBe(200); expect(response.body.roles).toEqual(['ROLE_ADMIN']);
    expect(fetchProxyPilotRights).toHaveBeenCalledWith(ucid);
  });
  it('rejects malformed identities before looking up privileges', async () => {
    const response = await request(app).get('/rights/list').set(proxyAuthHeader()).set('X-DCS-UCID', 'invalid');
    expect(response.status).toBe(404); expect(fetchProxyPilotRights).not.toHaveBeenCalled();
  });
});
