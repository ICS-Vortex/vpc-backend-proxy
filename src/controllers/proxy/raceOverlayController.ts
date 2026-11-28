import { config } from '@/config';
import { toMercurePublishFailureDto, toMercurePublishSuccessDto } from '@/dto/mercureDto';
import logger from '@/logger';
import { getValidatedBody, getValidatedParams } from '@/middleware/validateRequest';
import { buildRaceOverlayLiveTopic } from '@/mercure/topics';
import { createMercureTimestamp, publishMercureUpdate } from '@/mercure/publisher';
import { fetchProxyActivityIdBySlugForServer } from '@/repositories/proxy/ProxyRaceOverlayRepository';
import type { RaceOverlayLiveFrameBody, RaceOverlaySlugParams } from '@/validators/raceOverlaySchemas';
import type { Request, Response } from 'express';

export const proxy_race_overlay_live_ingest_Action = async (req: Request, res: Response) => {
  const server = req.proxyServer;
  if (!server) {
    return res.status(403).json({ message: 'race_overlay_forbidden' });
  }

  if (!config.mercure.jwtSecret || !config.mercure.hubUrl) {
    return res.status(503).json({ message: 'race_overlay_mercure_not_configured' });
  }

  const { slug } = getValidatedParams<RaceOverlaySlugParams>(req.validated);
  const frame = getValidatedBody<RaceOverlayLiveFrameBody>(req.validated);

  if (frame.activitySlug !== slug) {
    return res.status(400).json({ message: 'race_overlay_slug_mismatch' });
  }

  const activityId = await fetchProxyActivityIdBySlugForServer(server.id, slug);
  if (activityId === null) {
    return res.status(403).json({ message: 'race_overlay_activity_not_on_server' });
  }

  try {
    const eventId = await publishMercureUpdate({
      topic: buildRaceOverlayLiveTopic(slug),
      data: {
        ...frame,
        publishedAt: createMercureTimestamp(),
      },
      private: false,
    });

    return res.status(202).json(toMercurePublishSuccessDto({
      message: 'Race overlay frame published',
      eventId,
    }));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to publish race overlay frame', { error });

    return res.status(502).json(toMercurePublishFailureDto(`Failed to publish overlay frame: ${message}`));
  }
};