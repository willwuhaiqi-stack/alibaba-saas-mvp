import { createHash, randomUUID } from "node:crypto";

import type { TaskSpec } from "@browser-brain/shared";

interface PreviewTokenRecord {
  token: string;
  scopeKey: string;
  issuedAt: string;
}

const previewTokensByScope = new Map<string, PreviewTokenRecord>();
const previewTokensByToken = new Map<string, PreviewTokenRecord>();

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entryValue]) => `${JSON.stringify(key)}:${stableStringify(entryValue)}`);
    return `{${entries.join(",")}}`;
  }

  return JSON.stringify(value);
}

export function createTaskFilePreviewScope(taskFile: string): string {
  return `task-file:${taskFile}`;
}

export function createTaskPayloadPreviewScope(taskPayload: TaskSpec): string {
  const payloadDigest = createHash("sha256").update(stableStringify(taskPayload)).digest("hex");
  return `task-payload:${payloadDigest}`;
}

export function issuePreviewToken(scopeKey: string): PreviewTokenRecord {
  const previousRecord = previewTokensByScope.get(scopeKey);
  if (previousRecord) {
    previewTokensByToken.delete(previousRecord.token);
  }

  const record: PreviewTokenRecord = {
    token: randomUUID(),
    scopeKey,
    issuedAt: new Date().toISOString(),
  };
  previewTokensByScope.set(scopeKey, record);
  previewTokensByToken.set(record.token, record);
  return record;
}

export function validatePreviewToken(scopeKey: string, previewToken: string | undefined, subjectLabel: string): {
  ok: boolean;
  message?: string;
} {
  if (!previewToken || previewToken.trim().length === 0) {
    return {
      ok: false,
      message: "previewToken is required.",
    };
  }

  const activeRecord = previewTokensByScope.get(scopeKey);
  const tokenRecord = previewTokensByToken.get(previewToken);

  if (!activeRecord) {
    return {
      ok: false,
      message: tokenRecord
        ? `previewToken does not match ${subjectLabel}.`
        : `No active preview token exists for ${subjectLabel}.`,
    };
  }

  if (activeRecord.token !== previewToken) {
    return {
      ok: false,
      message:
        !tokenRecord || tokenRecord.scopeKey === scopeKey
          ? `previewToken is invalid or has been replaced by a newer preview for ${subjectLabel}.`
          : `previewToken does not match ${subjectLabel}.`,
    };
  }

  return { ok: true };
}
