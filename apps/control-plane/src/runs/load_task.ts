import { promises as fs } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { taskSpecSchema, type TaskSpec } from "@browser-brain/shared";

import { understandNaturalLanguageTask } from "./task_understanding";

interface TaskSpecFile extends Omit<TaskSpec, "startUrl"> {
  startUrl?: string;
  startPath?: string;
}

export async function loadTaskSpec(taskPath: string, rootDir: string): Promise<TaskSpec> {
  const raw = await fs.readFile(taskPath, "utf8");
  const trimmed = raw.trim();

  if (!trimmed.startsWith("{")) {
    return understandNaturalLanguageTask(trimmed);
  }

  const task = JSON.parse(trimmed) as TaskSpecFile;

  const startUrl =
    task.startUrl ??
    (task.startPath ? pathToFileURL(path.resolve(rootDir, task.startPath)).href : undefined);

  if (!startUrl) {
    throw new Error("Task file must contain either startUrl or startPath.");
  }

  return taskSpecSchema.parse({
    ...task,
    startUrl,
  });
}
