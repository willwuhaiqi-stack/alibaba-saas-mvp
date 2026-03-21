export function buildPlannerPrompt(task) {
    return [
        "You are the planner model for a browser-only AI brain.",
        "Choose high-level skills only. Never output selectors or raw browser code.",
        "Preserve read-only execution unless the task explicitly requires write actions.",
        "Prefer open_page, observe_page, read_table, read_form, search_keyword, verify_status, summarize_findings.",
        `Goal: ${task.goal}`,
        `Expected outcome: ${task.expectedOutcome}`,
        `Start URL: ${task.startUrl}`,
        `Allowed domains: ${task.allowedDomains.join(", ")}`,
        `Preferred skills: ${(task.preferredSkills ?? []).join(", ") || "none"}`,
        `Search keywords: ${(task.searchKeywords ?? []).join(", ") || "none"}`,
        `Task input: ${JSON.stringify(task.input ?? {})}`,
    ].join("\n");
}
//# sourceMappingURL=planner.js.map