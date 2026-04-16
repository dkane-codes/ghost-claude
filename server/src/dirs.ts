import path from "node:path";
import { existsSync, statSync } from "node:fs";

export type WorkingDir = {
  id: string;
  label: string;
  path: string;
};

/**
 * Parses the WORKING_DIRS env var into a validated, ordered list of allowed
 * working directories. Format:
 *   WORKING_DIRS=/abs/path[:Label],/abs/other[:Other]
 * Falls back to a single entry for `process.cwd()` when unset.
 *
 * Throws on misconfiguration so the server fails loud at startup rather than
 * silently dropping unreachable paths.
 */
export function loadWorkingDirs(raw: string | undefined): WorkingDir[] {
  const fallback: WorkingDir = {
    id: "default",
    label: path.basename(process.cwd()),
    path: process.cwd(),
  };

  if (!raw || !raw.trim()) return [fallback];

  const dirs: WorkingDir[] = [];
  const seenPaths = new Set<string>();
  const seenIds = new Set<string>();

  for (const entry of raw.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;

    const colon = trimmed.indexOf(":");
    const dirPath = colon === -1 ? trimmed : trimmed.slice(0, colon).trim();
    const label = colon === -1 ? path.basename(dirPath) : trimmed.slice(colon + 1).trim();

    if (!path.isAbsolute(dirPath)) {
      throw new Error(`WORKING_DIRS: "${dirPath}" must be an absolute path`);
    }
    if (!existsSync(dirPath) || !statSync(dirPath).isDirectory()) {
      throw new Error(`WORKING_DIRS: "${dirPath}" is not a directory`);
    }
    if (seenPaths.has(dirPath)) continue;
    seenPaths.add(dirPath);

    let id = slugify(label);
    let suffix = 2;
    while (seenIds.has(id)) id = `${slugify(label)}-${suffix++}`;
    seenIds.add(id);

    dirs.push({ id, label, path: dirPath });
  }

  return dirs.length ? dirs : [fallback];
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "dir";
}
