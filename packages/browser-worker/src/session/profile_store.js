import path from "node:path";
function sanitizeSegment(value) {
    return value.replace(/[^a-zA-Z0-9._-]/g, "_");
}
export function resolveProfilePaths(profilesDir, profileId, accountId, explicitStorageStatePath) {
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
//# sourceMappingURL=profile_store.js.map