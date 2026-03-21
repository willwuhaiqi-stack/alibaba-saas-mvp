import { structuredPerceptionSchema } from "@browser-brain/shared";
function normalizeText(value) {
    return value.replace(/\s+/g, " ").trim();
}
export async function collectStructuredPerception(page) {
    const result = await page.evaluate(() => {
        const domSummary = Array.from(document.querySelectorAll("main, section, article, nav, aside, h1, h2"))
            .map((element) => (element.textContent ?? "").replace(/\s+/g, " ").trim())
            .filter(Boolean)
            .slice(0, 12);
        const visibleTextBlocks = Array.from(document.querySelectorAll("p, li, td, th, span, div"))
            .map((element) => (element.textContent ?? "").replace(/\s+/g, " ").trim())
            .filter((text) => text.length > 0 && text.length < 220)
            .slice(0, 40);
        const tableSummaries = Array.from(document.querySelectorAll("table"))
            .slice(0, 5)
            .map((table, index) => {
            const headers = Array.from(table.querySelectorAll("th"))
                .map((header) => (header.textContent ?? "").replace(/\s+/g, " ").trim())
                .filter(Boolean);
            const rows = Array.from(table.querySelectorAll("tr"))
                .slice(1, 6)
                .map((row) => Array.from(row.querySelectorAll("td, th"))
                .map((cell) => (cell.textContent ?? "").replace(/\s+/g, " ").trim())
                .filter(Boolean))
                .filter((rowValues) => rowValues.length > 0);
            return {
                name: table.getAttribute("aria-label") || table.id || `table-${index + 1}`,
                headers,
                rowCount: table.querySelectorAll("tbody tr").length || rows.length,
                rows,
            };
        });
        const formSummaries = Array.from(document.querySelectorAll("form"))
            .slice(0, 3)
            .map((form, index) => {
            const fields = Array.from(form.querySelectorAll("input, textarea, select"))
                .map((field) => {
                const element = field;
                const label = form.querySelector(`label[for="${element.id}"]`)?.textContent ||
                    element.getAttribute("aria-label") ||
                    element.getAttribute("placeholder") ||
                    element.name;
                return {
                    label: (label ?? "").replace(/\s+/g, " ").trim(),
                    name: element.name || element.id || `field-${index}`,
                    type: element.getAttribute("type") || element.tagName.toLowerCase(),
                    value: "value" in element ? String(element.value ?? "") : "",
                };
            })
                .filter((field) => field.label || field.name);
            return {
                name: form.getAttribute("aria-label") || form.id || `form-${index + 1}`,
                fields,
            };
        });
        const controlSummaries = Array.from(document.querySelectorAll("button, a, input[type=button], input[type=submit]"))
            .slice(0, 20)
            .map((control) => ({
            role: control.tagName.toLowerCase(),
            text: (control.textContent ?? "").replace(/\s+/g, " ").trim() ||
                control.getAttribute("aria-label") ||
                control.getAttribute("value") ||
                "",
            disabled: control.disabled ?? false,
        }))
            .filter((control) => control.text.length > 0);
        const stateTags = [
            document.querySelector("[role='dialog']") ? "dialog_open" : null,
            document.querySelector("table") ? "has_table" : null,
            document.querySelector("form") ? "has_form" : null,
        ].filter(Boolean);
        const navigationContext = Array.from(document.querySelectorAll("nav a, [aria-label='breadcrumb'] a"))
            .map((link) => (link.textContent ?? "").replace(/\s+/g, " ").trim())
            .filter(Boolean)
            .slice(0, 10);
        return {
            url: window.location.href,
            title: document.title || "Untitled Page",
            domSummary,
            visibleTextBlocks,
            tableSummaries,
            formSummaries,
            controlSummaries,
            stateTags,
            navigationContext,
        };
    });
    result.domSummary = result.domSummary.map(normalizeText);
    result.visibleTextBlocks = result.visibleTextBlocks.map(normalizeText);
    return structuredPerceptionSchema.parse(result);
}
//# sourceMappingURL=perception.js.map