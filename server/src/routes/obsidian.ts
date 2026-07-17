import { Router } from "express";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { cache } from "../lib/cache.js";
import { configStore } from "../lib/configStore.js";

const execFileAsync = promisify(execFile);

/** Keep CLI calls rare — each invocation can spawn a full Obsidian process. */
const OBSIDIAN_TTL_MS = 5 * 60_000;

type ObsidianTask = {
  task: string;
  status?: string;
  path?: string;
  file?: string;
  line?: number;
};

type ObsidianPayload = {
  updatedAt: number;
  path: string;
  tasks: Array<{
    text: string;
    status: string;
    note: string | null;
    line: number | null;
  }>;
  available: boolean;
};

let inFlight: Promise<ObsidianPayload> | null = null;

function normalizeTasks(raw: unknown): ObsidianTask[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is ObsidianTask => {
      return (
        typeof item === "object" &&
        item !== null &&
        typeof (item as ObsidianTask).task === "string"
      );
    });
  }
  if (
    typeof raw === "object" &&
    raw !== null &&
    Array.isArray((raw as { tasks?: unknown }).tasks)
  ) {
    return normalizeTasks((raw as { tasks: unknown }).tasks);
  }
  return [];
}

async function isObsidianRunning(): Promise<boolean> {
  try {
    // macOS/Linux: only talk to CLI if Obsidian is already open.
    // Invoking `obsidian` while closed (or too often) can spawn extra Electron windows.
    await execFileAsync("pgrep", ["-xi", "Obsidian"], { timeout: 2_000 });
    return true;
  } catch {
    return false;
  }
}

async function runObsidian(args: string[]): Promise<string> {
  const { stdout } = await execFileAsync("obsidian", args, {
    timeout: 10_000,
    maxBuffer: 2 * 1024 * 1024,
  });
  return stdout.trim();
}

async function fetchTasks(vaultPath: string): Promise<ObsidianPayload> {
  const running = await isObsidianRunning();
  if (!running) {
    const error = new Error(
      "Obsidian is not running — open it once, then refresh this tile",
    );
    (error as Error & { code?: string }).code = "OBSIDIAN_NOT_RUNNING";
    throw error;
  }

  const stdout = await runObsidian([
    "tasks",
    "todo",
    `path=${vaultPath}`,
    "format=json",
  ]);

  let parsed: unknown = [];
  if (stdout.length > 0) {
    try {
      parsed = JSON.parse(stdout) as unknown;
    } catch {
      const start = stdout.indexOf("[");
      const end = stdout.lastIndexOf("]");
      if (start >= 0 && end > start) {
        parsed = JSON.parse(stdout.slice(start, end + 1)) as unknown;
      }
    }
  }

  const tasks = normalizeTasks(parsed).map((task) => ({
    text: task.task,
    status: task.status ?? "todo",
    note: task.path ?? task.file ?? null,
    line: task.line ?? null,
  }));

  return {
    updatedAt: Date.now(),
    path: vaultPath,
    tasks,
    available: true,
  };
}

export const obsidianRouter = Router();

obsidianRouter.get("/tasks", async (_req, res) => {
  try {
    const config = await configStore.read();
    const { path: vaultPath } = config.tiles.obsidian;
    const cacheKey = `obsidian:tasks:${vaultPath}`;
    const cached = cache.get<ObsidianPayload>(cacheKey);

    if (cached) {
      res.json({ ...cached, fromCache: true });
      return;
    }

    if (!inFlight) {
      inFlight = fetchTasks(vaultPath).finally(() => {
        inFlight = null;
      });
    }

    const payload = await inFlight;
    cache.set(cacheKey, payload, OBSIDIAN_TTL_MS);
    res.json({ ...payload, fromCache: false });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const code =
      error instanceof Error
        ? (error as Error & { code?: string }).code
        : undefined;
    const notRunning =
      code === "OBSIDIAN_NOT_RUNNING" ||
      message.includes("ENOENT") ||
      message.toLowerCase().includes("not found");

    console.error("obsidian route error:", error);
    res.status(notRunning ? 503 : 500).json({
      error: notRunning
        ? message.includes("not running")
          ? message
          : "Obsidian is not running or the CLI is unavailable"
        : "Failed to read Obsidian tasks",
      available: false,
    });
  }
});
