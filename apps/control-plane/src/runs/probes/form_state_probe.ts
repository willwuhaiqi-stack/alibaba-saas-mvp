import { launchBrowserSession } from "@browser-brain/browser-worker";

export interface FormFieldState {
  selector: string;
  count: number;
  visible: boolean;
  disabled: boolean;
  checked: boolean | null;
  value: string | null;
  text: string | null;
  errorText: string | null;
}

function normalizeText(value: string | null | undefined) {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

export async function inspectFormFieldState(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  selector: string,
): Promise<FormFieldState> {
  const locator = page.locator(selector).first();
  const count = await page.locator(selector).count().catch(() => 0);
  if (count === 0) {
    return {
      selector,
      count: 0,
      visible: false,
      disabled: false,
      checked: null,
      value: null,
      text: null,
      errorText: null,
    };
  }

  const [visible, disabled, checked, value, text, errorText] = await Promise.all([
    locator.isVisible().catch(() => false),
    locator.isDisabled().catch(() => false),
    locator.evaluate((node) => {
      if (node instanceof HTMLInputElement && /checkbox|radio/i.test(node.type)) {
        return node.checked;
      }
      return null;
    }).catch(() => null),
    locator.evaluate((node) => {
      if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement) {
        return node.value ?? null;
      }
      return null;
    }).catch(() => null),
    locator.innerText().then((item) => normalizeText(item) || null).catch(() => null),
    locator.evaluate((node) => {
      const root = node.closest(".next-form-item,.compo-upload,.compo-agreement") ?? node.parentElement;
      if (!root) {
        return null;
      }
      const error = root.querySelector(".error,.next-form-item-help,.next-form-item-explain");
      return (error?.textContent ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim() || null;
    }).catch(() => null),
  ]);

  return {
    selector,
    count,
    visible,
    disabled,
    checked,
    value,
    text,
    errorText,
  };
}
