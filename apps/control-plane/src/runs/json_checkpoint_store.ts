import { promises as fs } from "node:fs";
import path from "node:path";

import type { BrainState, CheckpointStore } from "@browser-brain/shared";

export class JsonCheckpointStore implements CheckpointStore {
  constructor(private readonly checkpointDir: string) {}

  async save(state: BrainState): Promise<void> {
    await fs.mkdir(this.checkpointDir, { recursive: true });
    await fs.writeFile(this.getPath(state.runId), JSON.stringify(state, null, 2), "utf8");
  }

  async load(runId: string): Promise<BrainState | null> {
    try {
      const content = await fs.readFile(this.getPath(runId), "utf8");
      return JSON.parse(content) as BrainState;
    } catch {
      return null;
    }
  }

  private getPath(runId: string): string {
    return path.join(this.checkpointDir, `${runId}.json`);
  }
}

