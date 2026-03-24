export interface AcceptanceClosureEvidence {
  runId: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  apiRunId: string;
  uiRunId: string;
  requiredRunIdPrefix?: string;
}

export function buildAcceptanceClosureEvidence(evidence: AcceptanceClosureEvidence) {
  const mismatches = [
    ["api", evidence.apiRunId],
    ["ui", evidence.uiRunId],
  ].filter(([, candidateRunId]) => candidateRunId !== evidence.runId);

  if (mismatches.length > 0) {
    const mismatchSummary = mismatches.map(([label, candidateRunId]) => `${label}=${candidateRunId}`).join(", ");
    throw new Error(`Acceptance evidence must use the same runId across report/api/ui. expected=${evidence.runId}; got ${mismatchSummary}`);
  }

  if (evidence.requiredRunIdPrefix && !evidence.runId.startsWith(evidence.requiredRunIdPrefix)) {
    throw new Error(
      `Acceptance evidence runId must start with ${evidence.requiredRunIdPrefix}. got ${evidence.runId}`,
    );
  }

  return {
    generatedAt: new Date().toISOString(),
    runId: evidence.runId,
    reportJsonPath: evidence.reportJsonPath,
    reportMarkdownPath: evidence.reportMarkdownPath,
    apiRunId: evidence.apiRunId,
    uiRunId: evidence.uiRunId,
    requiredRunIdPrefix: evidence.requiredRunIdPrefix ?? null,
  };
}
