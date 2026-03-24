export type RiskLevel = "read_only" | "low_risk_write" | "high_risk_write";
export type StepType = "skill" | "capability_invocation";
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
  | "summarize_findings"
  | "invoke_capability";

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
  cdpEndpointUrl?: string;
  attachUrlIncludes?: string[];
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

export type CapabilityInvocationDecision = "finalize" | "retry" | "replan" | "await_human_approval";

export interface CapabilityInvocationStepContract {
  capabilityId: string;
  operation: string;
  target: string;
  payload: Record<string, unknown>;
  constraints: string[];
  expectedResult: string;
  verifierHints: string[];
  approvalRequirement: "none" | "human_before_execute";
  selectionReason: string;
}

export interface StepPlan {
  stepId: string;
  stepType?: StepType;
  title: string;
  skillName: SkillName;
  intent: string;
  expectedOutcome: string;
  riskLevel: RiskLevel;
  readOnly: boolean;
  input: Record<string, unknown>;
  capabilityInvocation?: CapabilityInvocationStepContract;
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

export interface CapabilityInvocationResult {
  status: "success" | "blocked" | "failed";
  capabilityId: string;
  operation: string;
  result: Record<string, unknown>;
  evidence: {
    adapterSource?: string | null;
    sources: string[];
    summary: string[];
    debug?: Record<string, unknown>;
  };
  verification: {
    passed: boolean;
    reason: string;
    decision: CapabilityInvocationDecision;
  };
  blocker: {
    type: string;
    summary: string;
  } | null;
  nextAction: {
    decision: CapabilityInvocationDecision;
    reason: string;
    pathId: string | null;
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
  deliverableItems?: Array<{
    title: string;
    href: string | null;
    summary: string;
  }>;
  pageSections?: Array<{
    pageKind: string;
    heading: string;
    summary: string;
    visibleRowCount?: number;
    columnHeaders?: string[];
    metrics?: Array<{
      label: string;
      value: string;
      trend?: string | null;
    }>;
    keySignals?: string[];
    deliverableItems?: Array<{
      title: string;
      href: string | null;
      summary: string;
    }>;
  }>;
  capabilityInvocations?: Array<{
    capabilityId: string;
    operation: string;
    status: string;
    selectionReason: string;
    resultSummary: string;
    verifierDecision: CapabilityInvocationDecision;
    verificationReason: string;
    nextAction: string;
    evidenceSummary: string[];
  }>;
}
