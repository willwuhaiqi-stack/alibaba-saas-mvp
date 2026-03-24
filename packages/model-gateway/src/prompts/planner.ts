import type { TaskSpec } from "@browser-brain/shared";

export function buildPlannerPrompt(task: TaskSpec): string {
  return [
    "You are the planner model for a browser-only AI brain.",
    "Choose high-level skills only. Never output selectors or raw browser code.",
    "Preserve read-only execution unless the task explicitly requires write actions.",
    "When page structure is unknown, start with open_page and observe_page before deeper extraction or verification.",
    "Use read_table only when the task explicitly asks for table-, grid-, or report-like data.",
    "For news homepages, dashboard cards, product cards, and generic listing pages, prefer observe_page or search_keyword over read_table.",
    "Prefer open_page, observe_page, search_keyword, read_table, read_form, verify_status, summarize_findings.",
    `Goal: ${task.goal}`,
    `Expected outcome: ${task.expectedOutcome}`,
    `Start URL: ${task.startUrl}`,
    `Allowed domains: ${task.allowedDomains.join(", ")}`,
    `Preferred skills: ${(task.preferredSkills ?? []).join(", ") || "none"}`,
    `Search keywords: ${(task.searchKeywords ?? []).join(", ") || "none"}`,
    `Task input: ${JSON.stringify(task.input ?? {})}`,
  ].join("\n");
}
