import type { ToolDetails, ToolFileOperation } from "./generated/protocol";

const PREVIEW_LIMIT = 2048;

export interface ToolActivityFile {
  path: string;
  operation: ToolFileOperation;
  diff: string | null;
}

export type ToolActivity =
  | { kind: "command"; command: string | null }
  | { kind: "read"; path: string }
  | { kind: "search"; query: string; scope?: string; mode?: "files" | "web" }
  | { kind: "files"; files: ToolActivityFile[] };

// Only close the outer object after a complete string value. JSON.parse still
// validates the prefix, including all escapes and any nested structures.
function partialArguments(input: string): unknown {
  let depth = 0, end = 0;
  let quoted = false, value = false;
  for (let i = 0; i < Math.min(input.length, PREVIEW_LIMIT); i++) {
    const c = input[i];
    if (quoted) {
      if (c === "\\") i++;
      else if (c === '"') {
        quoted = false;
        if (depth === 1 && value) end = i + 1;
      }
    } else if (c === '"') quoted = true;
    else if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      if (--depth <= 0) return null;
    } else if (depth === 1 && (c === ":" || c === ",")) value = c === ":";
  }
  if (!end) return null;
  try { return JSON.parse(input.slice(0, end) + "}"); } catch { return null; }
}

function argumentsOf(tool: ToolDetails): unknown {
  // An oversized replacement can leave the previous input in the record.
  if (!tool.input || tool.input_truncated || tool.input.length > 16 * 1024) return null;
  try { return JSON.parse(tool.input); } catch {
    return tool.state.kind === "running" ? partialArguments(tool.input) : null;
  }
}

function field(input: unknown, ...keys: string[]) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  for (const key of keys) {
    const value = (input as Record<string, unknown>)[key];
    if (typeof value === "string" && value.trim() && !value.includes("\0")) return value;
  }
  return null;
}

function searchActivity(tool: ToolDetails): ToolActivity | null {
  const input = argumentsOf(tool);
  const term = field(input, "pattern", "query", "searchTerm", "regex", "grep", "needle")?.trim();
  if (tool.name === "Web search" || tool.name === "WebSearch") {
    return term ? { kind: "search", mode: "web", query: term } : null;
  }
  const glob = field(input, "glob", "globPattern", "glob_pattern", "include", "filePattern", "file_pattern")?.trim();
  const query = term ?? glob;
  if (!query) return null;
  const path = field(input, "path", "file_path", "filePath", "target_directory", "targetDirectory", "directory", "cwd", "root");
  const target = path?.trim().split(/[\\/]/).filter(part => part && part !== ".").at(-1);
  const files = !term || tool.name === "Glob" || tool.name === "Search (glob)";
  const scope = target ?? (files ? undefined : glob);
  return { kind: "search", query, ...(files && { mode: "files" }), ...(scope && { scope }) };
}

/** Display only. The tool state decides whether a requested operation succeeded. */
export function toolActivity(tool: ToolDetails): ToolActivity | null {
  const kind = tool.classification?.kind;
  if (kind === "mcp") return null;
  if (kind === "shell") {
    if (!tool.input_truncated) return { kind: "command", command: field(argumentsOf(tool), "command", "cmd", "script") };
    const preview = field(tool, "command_preview");
    return { kind: "command", command: preview && preview.length <= PREVIEW_LIMIT ? preview : null };
  }

  const paths = tool.observed_files;
  if (paths?.length) {
    const operations = tool.file_operations?.length === paths.length ? tool.file_operations : null;
    const input = !kind && tool.name === "File changes" ? argumentsOf(tool) : null;
    const changes = Array.isArray(input) && input.length === paths.length ? input : null;
    return {
      kind: "files",
      files: paths.map((path, index) => {
        const change = changes?.[index];
        const diff = change?.path === path && typeof change.diff === "string" ? change.diff : null;
        return { path, operation: operations?.[index] ?? { kind: "unspecified" }, diff };
      }),
    };
  }
  if (kind === "search" || (!kind && ["Grep", "Glob", "Web search", "WebSearch"].includes(tool.name))) {
    return searchActivity(tool);
  }
  const read = (!kind && ["Read", "Image view"].includes(tool.name)) || (kind === "other" && tool.name === "view");
  if (!read && (kind || !["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(tool.name))) return null;
  const path = field(argumentsOf(tool), "file_path", "notebook_path", "path", "filename", "fileName");
  if (!path) return null;
  if (read) return { kind: "read", path };
  return { kind: "files", files: [{ path, operation: { kind: "unspecified" }, diff: null }] };
}
