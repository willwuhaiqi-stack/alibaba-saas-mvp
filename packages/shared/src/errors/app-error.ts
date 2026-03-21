export class AppError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class BrowserWorkerError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "BROWSER_WORKER_ERROR", details);
    this.name = "BrowserWorkerError";
  }
}

export class ModelGatewayError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "MODEL_GATEWAY_ERROR", details);
    this.name = "ModelGatewayError";
  }
}

