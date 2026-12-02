export class AppError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code = "ERROR") {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

export function badRequest(message: string): AppError {
  return new AppError(400, message, "BAD_REQUEST");
}

export function notFound(message = "Not found"): AppError {
  return new AppError(404, message, "NOT_FOUND");
}

export function forbidden(message = "You cannot modify this post"): AppError {
  return new AppError(403, message, "FORBIDDEN");
}
