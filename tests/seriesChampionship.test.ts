import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '@/createApp';
import { db } from '@/db';
import { proxyAuthHeader } from './setup';

const app = createApp();
const champion = { pilotId: 7, rank: 1, points: 55, roundsCount: 3, rounds: [{ roundId: 1, points: 18 }, { roundId: 2, points: 22 }, { roundId: 3, points: 15 }] };

const mockDatabase = (status = 'completed') => {
  vi.mocked(db.query).mockImplementation((async (sql: string) => {
    if (sql.includes('championship_standings')) return { rows: [{ id: 1, titleEn: 'Series', status, standings: JSON.stringify([champion]), championshipConfig: '{}' }] };
    if (sql.includes('events_series_rounds')) return { rows: [{ id: 2, status: 'locked', schedulePattern: '{}', scoringConfig: '{"maxEligibleRaces":4}', timezone: 'UTC' }] };
    if (sql.includes('events_series_standings')) return { rows: [{ pilotId: 7, rank: 1, points: 18, countedResultIds: '[1,3]' }] };
    return { rows: [{ id: 1, identifier: 'test-dcs-server', active: true }] };
  }) as typeof db.query);
};

beforeEach(() => { vi.clearAllMocks(); mockDatabase(); });

describe('championship API', () => {
  it('returns the finalized overall champion and per-round contributions', async () => {
    const response = await request(app).get('/series/1/standings').set(proxyAuthHeader());
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ finalized: true, championPilotIds: [7], standings: [champion] });
    expect(db.connect).not.toHaveBeenCalled();
  });

  it('does not declare the leader champion before the final round', async () => {
    mockDatabase('active');
    const response = await request(app).get('/series/1/standings').set(proxyAuthHeader());
    expect(response.body.championPilotIds).toEqual([]);
    expect(response.body.finalized).toBe(false);
  });

  it('reads locked round standings without recalculating or opening a write transaction', async () => {
    const response = await request(app).get('/series/rounds/2/standings').set(proxyAuthHeader());
    expect(response.status).toBe(200);
    expect(response.body.round).toMatchObject({ finalized: true, scoringConfig: { maxEligibleRaces: 4 } });
    expect(response.body.standings[0].countedResultIds).toEqual([1, 3]);
    expect(db.connect).not.toHaveBeenCalled();
    for (const [sql] of vi.mocked(db.query).mock.calls) expect(String(sql)).not.toMatch(/\b(INSERT|UPDATE|DELETE)\b/);
  });

  it('enforces server authentication and rejects invalid series identifiers', async () => {
    expect((await request(app).get('/series/1/standings')).status).toBe(403);
    expect((await request(app).get('/series/invalid/standings').set(proxyAuthHeader())).status).toBe(404);
  });
});
