export function buildBrowserAssistPrompt(state, perception) {
    return [
        "You are the browser-assist model for a browser-only task executor.",
        "Summarize the current page findings in 2-4 concise sentences.",
        "Prefer concrete facts over speculation.",
        `Task goal: ${state.taskSpec.goal}`,
        `Current step: ${state.currentStep?.title ?? "none"}`,
        `Page title: ${perception.title}`,
        `Page URL: ${perception.url}`,
        `Visible text blocks: ${perception.visibleTextBlocks.slice(0, 8).join(" | ")}`,
        `Tables: ${perception.tableSummaries.length}`,
        `Forms: ${perception.formSummaries.length}`,
        `Controls: ${perception.controlSummaries.length}`,
    ].join("\n");
}
//# sourceMappingURL=browser_assist.js.map