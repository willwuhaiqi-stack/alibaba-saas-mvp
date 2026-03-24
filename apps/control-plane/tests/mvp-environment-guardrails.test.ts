import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const currentFile = fileURLToPath(import.meta.url);
const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");

function walkFiles(rootDir: string, predicate: (filePath: string) => boolean): string[] {
  const results: string[] = [];
  const stack = [rootDir];

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) {
      continue;
    }

    for (const entry of readdirSync(current)) {
      const fullPath = path.join(current, entry);
      const stats = statSync(fullPath);
      if (stats.isDirectory()) {
        stack.push(fullPath);
        continue;
      }

      if (predicate(fullPath)) {
        results.push(fullPath);
      }
    }
  }

  return results.sort();
}

describe("mvp environment guardrails", () => {
  it("keeps workspace runtime ts-first and avoids relative .js shadow imports in source", () => {
    const packageJsonPaths = [
      "apps/control-plane/package.json",
      "packages/brain/package.json",
      "packages/browser-worker/package.json",
      "packages/model-gateway/package.json",
      "packages/observability/package.json",
      "packages/shared/package.json",
    ].map((relativePath) => path.join(workspaceRoot, relativePath));

    for (const packageJsonPath of packageJsonPaths) {
      const pkg = JSON.parse(readFileSync(packageJsonPath, "utf8")) as {
        main?: string;
        exports?: Record<string, string>;
        scripts?: Record<string, string>;
      };

      const hasTsMain = typeof pkg.main === "string" && /\.ts$/.test(pkg.main);
      const exportTargets = Object.values(pkg.exports ?? {});
      const hasTsExports = exportTargets.some((value) => /\.ts$|\/\*$/.test(value));
      const hasTsScriptEntrypoint = Object.values(pkg.scripts ?? {}).some((value) => /tsx(?:\s+watch)?\s+src\/.+\.ts/.test(value));

      expect(
        hasTsMain || hasTsExports || hasTsScriptEntrypoint,
        `${packageJsonPath} should expose TypeScript sources for the tsx-driven MVP runtime`,
      ).toBe(true);
      for (const exportTarget of exportTargets) {
        expect(exportTarget, packageJsonPath).toMatch(/\.ts$|\/\*$/);
      }
    }

    const sourceRoots = [
      "apps/control-plane/src",
      "packages/brain/src",
      "packages/browser-worker/src",
      "packages/model-gateway/src",
      "packages/shared/src",
    ].map((relativePath) => path.join(workspaceRoot, relativePath));

    const tsFiles = sourceRoots.flatMap((rootDir) => walkFiles(rootDir, (filePath) => filePath.endsWith(".ts")));
    const relativeJsImports: string[] = [];

    for (const tsFile of tsFiles) {
      const source = readFileSync(tsFile, "utf8");
      if (/from\s+["']\.\.?\//.test(source) && /\.js["']/.test(source)) {
        relativeJsImports.push(path.relative(workspaceRoot, tsFile));
      }
    }

    expect(relativeJsImports).toEqual([]);
  });

  it("keeps reports free of temporary executable diagnostics and known shadow audit leftovers", () => {
    const reportsDir = path.join(workspaceRoot, "reports");
    const reportFiles = readdirSync(reportsDir);
    const executableDiagnostics = reportFiles.filter((fileName) => fileName.endsWith(".ts") || fileName.endsWith(".js"));
    const forbiddenDiagnostics = reportFiles.filter((fileName) =>
      /^(drift-locate-|news-final-report-(chain|items|failed-steps|first-title-codes|readable-check|run-breakdown|title2-codes|unicode-check)|taskprompt-news-draft-check-|panel-news-final-report-api-title-codes\.json$|panel-final-report-snapshot-check\.json$|final-report-acceptance-|provider-stability-)/.test(
        fileName,
      ),
    );

    expect(executableDiagnostics).toEqual([]);
    expect(forbiddenDiagnostics).toEqual([]);
  });
});
