import { promises as fs } from "node:fs";
import path from "node:path";
export class LangfuseClient {
    config;
    events = [];
    logPath;
    constructor(config) {
        this.config = config;
        this.logPath = path.join(this.config.app.reportsDir, "langfuse-events.jsonl");
    }
    enqueue(event) {
        this.events.push(event);
        if (this.events.length >= this.config.langfuse.flushAt) {
            void this.flush().catch(() => undefined);
        }
    }
    async flush() {
        await fs.mkdir(path.dirname(this.logPath), { recursive: true });
        if (this.events.length === 0) {
            return;
        }
        const batch = this.events.splice(0, this.events.length);
        const lines = batch.map((event) => JSON.stringify(event)).join("\n") + "\n";
        await fs.appendFile(this.logPath, lines, "utf8");
        if (this.config.langfuse.enabled &&
            this.config.langfuse.publicKey &&
            this.config.langfuse.secretKey &&
            batch.length > 0) {
            const auth = Buffer.from(`${this.config.langfuse.publicKey}:${this.config.langfuse.secretKey}`).toString("base64");
            await fetch(`${this.config.langfuse.baseUrl.replace(/\/$/, "")}/api/public/ingestion`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Basic ${auth}`,
                },
                body: JSON.stringify({ batch }),
            }).catch(() => undefined);
        }
    }
}
//# sourceMappingURL=client.js.map