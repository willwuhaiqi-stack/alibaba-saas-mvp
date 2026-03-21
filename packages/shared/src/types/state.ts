import type {
  ActionArtifact,
  ActionResult,
  FinalReport,
  GraphNodeName,
  RiskLevel,
  RunStatus,
  StepPlan,
  StepRecord,
  TaskSpec,
  VerificationResult,
} from "./brain";
import type { BrowserSessionInfo, StructuredPerception } from "./browser";

export interface BrainState {
  taskId: string;
  runId: string;
  taskSpec: TaskSpec;
  status: RunStatus;
  currentUrl: string;
  pageSummary: string[];
  stepQueue: StepPlan[];
  currentStep: StepPlan | null;
  currentSkill: StepPlan["skillName"] | null;
  currentStepIndex: number;
  lastPerception: StructuredPerception | null;
  lastActionResult: ActionResult | null;
  verificationResult: VerificationResult | null;
  retryCount: number;
  riskLevel: RiskLevel;
  needsHumanApproval: boolean;
  humanDecision: "approved" | "rejected" | null;
  humanDecisionAt: string | null;
  humanDecisionNote: string | null;
  pendingHumanReason: string | null;
  browserSession: BrowserSessionInfo | null;
  resumeNode: GraphNodeName;
  artifacts: ActionArtifact[];
  stepRecords: StepRecord[];
  finalReport: FinalReport | null;
  error: {
    code: string;
    message: string;
  } | null;
}

export interface CheckpointStore {
  save(state: BrainState): Promise<void>;
  load(runId: string): Promise<BrainState | null>;
}
