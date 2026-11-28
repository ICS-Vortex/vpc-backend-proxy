import type { ZodError } from 'zod';
import type { ValidationIssue } from '@/validation/requestValidationError';

export const mapZodIssues = (error: ZodError): ValidationIssue[] => {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join('.') : 'request',
    code: issue.code,
  }));
};