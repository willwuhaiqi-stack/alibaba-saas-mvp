export type RiskLevel = "read_only" | "low_risk_write" | "high_risk_write";
export type GraphNodeName =
  | "intake"
  | "plan"
  | "select_next_step"
  | "execute_skill"
  | "verify_step"
  | "retry_or_replan"
  | "interrupt_for_human"
  | "finalize";

export type SkillName =
  | "open_page"
  | "observe_page"
  | "read_table"
  | "read_form"
  | "search_keyword"
  | "click_action"
  | "fill_form"
  | "submit_and_wait"
  | "verify_status"
  | "summarize_findings";

export type RunStatus = "queued" | "running" | "waiting_human" | "completed" | "failed";

export interface LoginStateCheck {
  urlIncludes?: string[];
  cookieNames?: string[];
  textIncludes?: string[];
}

export interface BrowserSessionConfig {
  profileId?: string;
  accountId?: string;
  persistProfile?: boolean;
  reuseCookies?: boolean;
  storageStatePath?: string;
  loginCheck?: LoginStateCheck;
}

export interface TaskSpec {
  taskId: string;
  title: string;
  goal: string;
  startUrl: string;
  allowedDomains: string[];
  expectedOutcome: string;
  expectedOutput?: string;
  constraints?: string[];
  mode?: "read_only" | "read_then_write" | "write";
  preferredSkills?: SkillName[];
  searchKeywords?: string[];
  approvalTokens?: string[];
  browserSession?: BrowserSessionConfig;
  input?: Record<string, unknown>;
}

export interface StepPlan {
  stepId: string;
  title: string;
  skillName: SkillName;
  intent: string;
  expectedOutcome: string;
  riskLevel: RiskLevel;
  readOnly: boolean;
  input: Record<string, unknown>;
}

export interface ActionArtifact {
  kind: "screenshot" | "json" | "text" | "html" | "trace";
  label: string;
  path: string;
}

export interface ActionResult {
  stepId: string;
  skillName: SkillName;
  status: "success" | "failed" | "blocked";
  summary: string;
  data?: Record<string, unknown>;
  artifacts: ActionArtifact[];
  startedAt: string;
  completedAt: string;
  durationMs: number;
  error?: {
    code: string;
    message: string;
  };
}

export interface VerificationResult {
  passed: boolean;
  reason: string;
  shouldRetry: boolean;
  shouldReplan: boolean;
  shouldInterrupt: boolean;
  nextHint: string | null;
  errorType?: string;
}

export interface StepRecord {
  stepId: string;
  nodeName: string;
  status: "started" | "completed" | "failed" | "waiting_human";
  skillName?: SkillName;
  timestamp: string;
  details: Record<string, unknown>;
}

export interface FinalReport {
  status: RunStatus;
  summary: string;
  completedSteps: string[];
  failedStepId?: string;
  verificationSummary: string;
  fallbackSummary: string;
  artifactPaths: string[];
}
