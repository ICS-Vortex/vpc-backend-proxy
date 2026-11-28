export type ValidationIssue = {
  field: string;
  code: string;
};

export class RequestValidationError extends Error {
  public readonly statusCode = 400;

  public readonly code = 'VALIDATION_ERROR';

  public constructor(public readonly issues: ValidationIssue[]) {
    super('Invalid request');
    this.name = 'RequestValidationError';
  }
}