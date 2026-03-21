import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";
import { loadBrainConfig } from "@browser-brain/shared";
export function loadAppConfig() {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    const rootDir = path.resolve(currentDir, "../../../..");
    return loadBrainConfig(rootDir);
}
//# sourceMappingURL=load.js.map