import path from "node:path";

function sanitizeSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export interface BrowserProfilePaths {
  profileId: string;
  accountId?: string;
  profileDir: string;
  storageStatePath: string;
  cookieStatePath: string;
}

export function resolveProfilePaths(
  profilesDir: string,
  profileId: string,
  accountId?: string,
  explicitStorageStatePath?: string,
): BrowserProfilePaths {
  const safeProfileId = sanitizeSegment(profileId || "default");
  const safeAccountId = accountId ? sanitizeSegment(accountId) : undefined;
  const baseDir = safeAccountId
    ? path.join(profilesDir, safeProfileId, safeAccountId)
    : path.join(profilesDir, safeProfileId);

  return {
    profileId: safeProfileId,
    accountId: safeAccountId,
    profileDir: baseDir,
    storageStatePath: explicitStorageStatePath ?? path.join(baseDir, "storage-state.json"),
    cookieStatePath: path.join(baseDir, "cookies.json"),
  };
}
