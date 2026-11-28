import { config } from '@/config';
import logger from '@/logger';
import jwt from 'jsonwebtoken';

type MercurePublishRequest = {
  topic: string;
  data: Record<string, unknown>;
  private?: boolean;
  id?: string;
  type?: string;
  retry?: number;
};

const createMercurePublisherToken = () => {
  if (!config.mercure.jwtSecret) {
    throw new Error('Mercure JWT secret is not configured.');
  }

  return jwt.sign(
    {
      mercure: {
        publish: ['*'],
      },
    },
    config.mercure.jwtSecret,
    {
      algorithm: 'HS256',
    },
  );
};

export const publishMercureUpdate = async ({ topic, data, private: isPrivate = false, id, type, retry }: MercurePublishRequest) => {
  if (!config.mercure.hubUrl) {
    throw new Error('Mercure hub URL is not configured.');
  }

  const formData = new URLSearchParams();
  formData.append('topic', topic);
  formData.append('data', JSON.stringify(data));

  if (isPrivate) {
    formData.append('private', 'on');
  }

  if (id) {
    formData.append('id', id);
  }

  if (type) {
    formData.append('type', type);
  }

  if (retry !== undefined) {
    formData.append('retry', String(retry));
  }

  let response: globalThis.Response;

  try {
    response = await fetch(config.mercure.hubUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${createMercurePublisherToken()}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    });
  } catch (error) {
    logger.error('Mercure publish request failed', { error });
    throw error;
  }

  if (!response.ok) {
    const responseBody = await response.text();
    logger.error('Mercure publish failed', { status: response.status, bodySnippet: responseBody.slice(0, 500) });
    throw new Error(`Mercure publish failed with status ${response.status}: ${responseBody}`);
  }

  return response.text();
};

export const createMercureTimestamp = () => {
  return Math.floor(Date.now() / 1000);
};