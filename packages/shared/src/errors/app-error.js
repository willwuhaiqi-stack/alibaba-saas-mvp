export class AppError extends Error {
    code;
    details;
    constructor(message, code, details) {
        super(message);
        this.code = code;
        this.details = details;
        this.name = "AppError";
    }
}
export class BrowserWorkerError extends AppError {
    constructor(message, details) {
        super(message, "BROWSER_WORKER_ERROR", details);
        this.name = "BrowserWorkerError";
    }
}
export class ModelGatewayError extends AppError {
    constructor(message, details) {
        super(message, "MODEL_GATEWAY_ERROR", details);
        this.name = "ModelGatewayError";
    }
}
//# sourceMappingURL=app-error.js.map