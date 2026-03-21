export function buildVerifierPrompt(state) {
    return [
        "You are the verifier model for a browser-only AI brain.",
        "Judge whether the current step passed and whether to retry, replan, or interrupt.",
        "Return a conservative decision for risky write steps.",
        `Current step: ${state.currentStep?.title ?? "none"}`,
        `Expected outcome: ${state.currentStep?.expectedOutcome ?? "none"}`,
        `Action summary: ${state.lastActionResult?.summary ?? "none"}`,
        `Action status: ${state.lastActionResult?.status ?? "none"}`,
        `Action data: ${JSON.stringify(state.lastActionResult?.data ?? {})}`,
        `Retry count: ${state.retryCount}`,
        `Current URL: ${state.currentUrl}`,
    ].join("\n");
}
//# sourceMappingURL=verifier.js.map