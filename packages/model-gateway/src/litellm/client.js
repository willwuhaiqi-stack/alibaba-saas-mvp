import { ModelGatewayError } from "@browser-brain/shared";
export class LiteLLMClient {
    _config;
    constructor(_config) {
        this._config = _config;
    }
    async complete(request) {
        const startedAt = Date.now();
        if (!request.candidate.baseUrl) {
            throw new ModelGatewayError("No base URL configured for the selected provider.", {
                provider: request.candidate.provider,
                providerName: request.candidate.providerName,
                role: request.candidate.role,
            });
        }
        const endpoint = resolveEndpoint(request.candidate);
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...(request.candidate.apiKey ? { Authorization: `Bearer ${request.candidate.apiKey}` } : {}),
            },
            body: JSON.stringify({
                model: request.candidate.qualifiedModel,
                temperature: 0,
                messages: request.messages,
                ...(!isMiniMaxCandidate(request.candidate) && request.expectsJson ? { response_format: { type: "json_object" } } : {}),
            }),
            signal: AbortSignal.timeout(request.timeoutMs),
        });
        if (!response.ok) {
            const errorBody = await response.text().catch(() => "");
            throw new ModelGatewayError(`LiteLLM request failed with status ${response.status}.`, {
                role: request.candidate.role,
                model: request.candidate.qualifiedModel,
                provider: request.candidate.provider,
                providerName: request.candidate.providerName,
                status: response.status,
                body: errorBody,
            });
        }
        const payload = (await response.json());
        if (isMiniMaxCandidate(request.candidate) && payload.base_resp && payload.base_resp.status_code && payload.base_resp.status_code !== 0) {
            throw new ModelGatewayError("MiniMax provider returned an application-level error.", {
                role: request.candidate.role,
                model: request.candidate.qualifiedModel,
                provider: request.candidate.provider,
                providerName: request.candidate.providerName,
                endpoint,
                statusCode: payload.base_resp.status_code,
                statusMessage: payload.base_resp.status_msg,
            });
        }
        const content = payload.choices?.[0]?.message?.content;
        if (!content) {
            throw new ModelGatewayError("LiteLLM response did not contain content.", {
                role: request.candidate.role,
                model: request.candidate.qualifiedModel,
                provider: request.candidate.provider,
                providerName: request.candidate.providerName,
                endpoint,
            });
        }
        return {
            role: request.candidate.role,
            model: request.candidate.qualifiedModel,
            provider: request.candidate.provider,
            providerName: request.candidate.providerName,
            runtimeMode: request.candidate.runtimeMode,
            latencyMs: Date.now() - startedAt,
            content: content.replace(/^```json\s*/i, "").replace(/```$/i, "").trim(),
        };
    }
}
function isMiniMaxCandidate(candidate) {
    return candidate.provider === "minimax" || candidate.providerName === "minimax";
}
function resolveEndpoint(candidate) {
    const baseUrl = candidate.baseUrl?.replace(/\/$/, "");
    if (!baseUrl) {
        throw new ModelGatewayError("No base URL configured for the selected provider.", {
            provider: candidate.provider,
            providerName: candidate.providerName,
            role: candidate.role,
        });
    }
    return isMiniMaxCandidate(candidate) ? `${baseUrl}/text/chatcompletion_v2` : `${baseUrl}/chat/completions`;
}
//# sourceMappingURL=client.js.map