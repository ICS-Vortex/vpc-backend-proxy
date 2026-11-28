import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { mapZodIssues } from '@/validation/mapZodIssues';
import { RequestValidationError } from '@/validation/requestValidationError';

export type ValidatedRequestParts = {
  params?: unknown;
  query?: unknown;
  body?: unknown;
};

export type RequestValidationSchemas = {
  params?: ZodTypeAny;
  query?: ZodTypeAny;
  body?: ZodTypeAny;
};

const parsePart = (schema: ZodTypeAny, value: unknown) => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new RequestValidationError(mapZodIssues(result.error));
  }

  return result.data;
};

export const validateRequest = (schemas: RequestValidationSchemas) => {
  return (request: Request, _response: Response, next: NextFunction): void => {
    try {
      const validated: ValidatedRequestParts = {};

      if (schemas.params) {
        validated.params = parsePart(schemas.params, request.params);
      }

      if (schemas.query) {
        validated.query = parsePart(schemas.query, request.query);
      }

      if (schemas.body) {
        validated.body = parsePart(schemas.body, request.body);
      }

      if (Object.keys(validated).length > 0) {
        request.validated = validated;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const getValidatedParams = <T>(validated: ValidatedRequestParts | undefined): T => {
  return validated?.params as T;
};

export const getValidatedBody = <T>(validated: ValidatedRequestParts | undefined): T => {
  return validated?.body as T;
};