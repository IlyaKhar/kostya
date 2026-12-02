export class HttpError extends Error {
  status: number;
  details: unknown;
  errors?: Record<string, string>;

  constructor(status: number, message: string, details: unknown = null, errors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.details = details;
    this.errors = errors;
  }
}
