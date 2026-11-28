export type MercurePublishSuccessDto = {
  success: true;
  message: string;
  eventId: string | null;
};

export type MercurePublishFailureDto = {
  success: false;
  message: string;
};

export const toMercurePublishSuccessDto = (payload: {
  message: string;
  eventId?: string | null;
}): MercurePublishSuccessDto => ({
  success: true,
  message: payload.message,
  eventId: payload.eventId ?? null,
});

export const toMercurePublishFailureDto = (message: string): MercurePublishFailureDto => ({
  success: false,
  message,
});