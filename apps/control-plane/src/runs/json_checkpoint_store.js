import { promises as fs } from "node:fs";
import path from "node:path";
export class JsonCheckpointStore {
    checkpointDir;
    constructor(checkpointDir) {
        this.checkpointDir = checkpointDir;
    }
    async save(state) {
        await fs.mkdir(this.checkpointDir, { recursive: true });
        await fs.writeFile(this.getPath(state.runId), JSON.stringify(state, null, 2), "utf8");
    }
    async load(runId) {
        try {
            const content = await fs.readFile(this.getPath(runId), "utf8");
            return JSON.parse(content);
        }
        catch {
            return null;
        }
    }
    getPath(runId) {
        return path.join(this.checkpointDir, `${runId}.json`);
    }
}
//# sourceMappingURL=json_checkpoint_store.js.map