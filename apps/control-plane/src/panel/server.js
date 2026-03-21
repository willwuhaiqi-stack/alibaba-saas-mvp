import http from "node:http";
import { loadAppConfig } from "../config/load";
import { buildProviderStatus } from "./provider_status";
function sendJson(response, statusCode, payload) {
    response.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
    });
    response.end(JSON.stringify(payload, null, 2));
}
async function main() {
    const config = loadAppConfig();
    const host = process.env.BRAIN_PANEL_HOST?.trim() || "127.0.0.1";
    const port = Number(process.env.BRAIN_PANEL_PORT ?? "4310");
    const server = http.createServer((request, response) => {
        const method = request.method ?? "GET";
        const url = new URL(request.url ?? "/", `http://${host}:${port}`);
        if (method === "GET" && url.pathname === "/api/panel/health") {
            sendJson(response, 200, {
                ok: true,
                service: "control-plane-panel",
                status: "alive",
                checkedAt: new Date().toISOString(),
            });
            return;
        }
        if (method === "GET" && url.pathname === "/api/panel/provider") {
            sendJson(response, 200, buildProviderStatus(config));
            return;
        }
        sendJson(response, 404, {
            ok: false,
            error: "not_found",
            message: `No route for ${method} ${url.pathname}`,
        });
    });
    server.listen(port, host, () => {
        console.log(JSON.stringify({
            service: "control-plane-panel",
            host,
            port,
            providerPath: `http://${host}:${port}/api/panel/provider`,
            healthPath: `http://${host}:${port}/api/panel/health`,
        }, null, 2));
    });
}
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
//# sourceMappingURL=server.js.map