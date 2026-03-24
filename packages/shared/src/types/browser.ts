import type { RiskLevel } from "./brain";

export interface TableSummary {
  name: string;
  headers: string[];
  rowCount: number;
  rows: string[][];
}

export interface FormSummary {
  name: string;
  fields: Array<{
    label: string;
    name: string;
    type: string;
    value: string;
  }>;
}

export interface ControlSummary {
  role: string;
  text: string;
  disabled: boolean;
}

export interface LinkSummary {
  text: string;
  href: string;
}

export interface StructuredPerception {
  url: string;
  title: string;
  domSummary: string[];
  visibleTextBlocks: string[];
  linkSummaries?: LinkSummary[];
  tableSummaries: TableSummary[];
  formSummaries: FormSummary[];
  controlSummaries: ControlSummary[];
  stateTags: string[];
  navigationContext: string[];
}

export interface PageMeta {
  url: string;
  title: string;
  loadState: string;
}

export interface LoginState {
  isLoggedIn: boolean;
  detectionMode: "configured_check" | "cookie_heuristic" | "unknown";
  checkedAt: string;
  evidence: string[];
}

export interface BrowserSessionInfo {
  profileId: string;
  accountId?: string;
  persistent: boolean;
  profileDir: string;
  storageStatePath: string;
  cookieStatePath: string;
  cookies: string[];
  loginState: LoginState;
}

export interface BrowserActionInstruction {
  action: "click" | "fill" | "submit";
  targetText?: string;
  selector?: string;
  formValues?: Record<string, string>;
  waitForText?: string;
  waitForUrlIncludes?: string;
  riskLevel: RiskLevel;
}
