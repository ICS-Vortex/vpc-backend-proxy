import { z } from 'zod';

export const raceOverlaySlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

const raceOverlayTrackPointSchema = z.object({
  racerId: z.string().trim().min(1),
  s: z.number().min(0).max(1),
  label: z.string().trim().min(1).max(64).optional(),
});

export const raceOverlayLiveFrameSchema = z
  .object({
    v: z.literal(1),
    ts: z.number().int().positive(),
    activitySlug: z.string().trim().min(1).max(160),
    sessionId: z.number().int().positive().optional(),
    standings: z.array(z.record(z.string(), z.unknown())).optional(),
    track: z.array(raceOverlayTrackPointSchema).optional(),
  })
  .strict();

export type RaceOverlaySlugParams = z.infer<typeof raceOverlaySlugParamsSchema>;
export type RaceOverlayLiveFrameBody = z.infer<typeof raceOverlayLiveFrameSchema>;