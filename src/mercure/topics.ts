/** OBS stream overlay — full frame from desktop worker (v1 JSON). */
export const buildRaceOverlayLiveTopic = (activitySlug: string) => {
  return `public/racing/overlay/${activitySlug}/live`;
};