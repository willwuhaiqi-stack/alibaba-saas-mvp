import { existsSync, mkdirSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import path from "node:path";

import {
  DEFAULT_ALIBABA_ATTACH_PROFILE_ID,
  DEFAULT_ALIBABA_ATTACH_ENDPOINT,
  DEFAULT_ALIBABA_SELLER_HOME_URL,
} from "../src/runs/alibaba_real_readonly";

function detectChromeExecutable(): string {
  const candidates = [
    path.join(process.env.ProgramFiles || "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
    path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Google", "Chrome", "Application", "chrome.exe"),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error("Google Chrome executable was not found. Install Chrome or provide a supported Chrome path.");
}

function ensureAttachPortAvailable(remoteDebuggingPort: string): void {
  try {
    const output = execFileSync("netstat", ["-ano", "-p", "tcp"], { encoding: "utf8" });
    if (new RegExp(`:${remoteDebuggingPort}\\s`, "i").test(output)) {
      throw new Error(`Remote debugging port ${remoteDebuggingPort} is already in use. Close the existing attachable Chrome session or pick another ALIBABA_ATTACH_ENDPOINT port.`);
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
  }
}

async function main() {
  const chromeExecutable = detectChromeExecutable();
  const attachEndpoint = process.env.ALIBABA_ATTACH_ENDPOINT?.trim() || DEFAULT_ALIBABA_ATTACH_ENDPOINT;
  const remoteDebuggingPort = new URL(attachEndpoint).port || "9222";
  ensureAttachPortAvailable(remoteDebuggingPort);

  const userDataDir =
    process.env.ALIBABA_ATTACH_USER_DATA_DIR?.trim() ||
    path.join(process.cwd(), "storage", "browser-profiles", DEFAULT_ALIBABA_ATTACH_PROFILE_ID);
  const targetUrl = process.env.ALIBABA_ATTACH_TARGET_URL?.trim() || DEFAULT_ALIBABA_SELLER_HOME_URL;
  mkdirSync(userDataDir, { recursive: true });

  const child = spawn(
    chromeExecutable,
    [
      `--remote-debugging-port=${remoteDebuggingPort}`,
      "--remote-debugging-address=127.0.0.1",
      `--user-data-dir=${userDataDir}`,
      targetUrl,
    ],
    {
      detached: true,
      stdio: "ignore",
    },
  );

  child.unref();

  console.log(
    JSON.stringify(
      {
        status: "launched",
        chromeExecutable,
        userDataDir,
        profileDirectory: "Default",
        cdpEndpointUrl: attachEndpoint,
        targetUrl,
        pid: child.pid,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(
    JSON.stringify(
      {
        status: "blocked",
        error: error instanceof Error ? error.message : String(error),
      },
      null,
      2,
    ),
  );
  process.exitCode = 1;
});
