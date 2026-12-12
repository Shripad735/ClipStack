import { convertFileSrc } from "@tauri-apps/api/core";

export type ClipboardEntryKind = "text" | "image";

export type ClipboardEntry = {
  id: number;
  kind: ClipboardEntryKind;
  content: string;
  imagePath: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  createdAt: number;
  pinned: boolean;
  lastCopiedAt: number | null;
  copyCount: number;
};

export type AppTheme = "dark" | "light" | "system";

export type AppSettings = {
  historyLimit: number;
  retentionDays: number;
  captureEnabled: boolean;
  launchOnLogin: boolean;
  pasteOnSelect: boolean;
  hideAfterCopy: boolean;
  showOnLaunch: boolean;
  theme: AppTheme;
};

export const defaultSettings: AppSettings = {
  historyLimit: 250,
  retentionDays: 30,
  captureEnabled: true,
  launchOnLogin: true,
  pasteOnSelect: true,
  hideAfterCopy: true,
  showOnLaunch: true,
  theme: "dark",
};

const previewHistory: ClipboardEntry[] = [
  {
    id: 1,
    kind: "text",
    content: "cargo tauri dev",
    imagePath: null,
    imageWidth: null,
    imageHeight: null,
    createdAt: Date.now() - 5 * 60_000,
    pinned: true,
    lastCopiedAt: null,
    copyCount: 1,
  },
  {
    id: 2,
    kind: "text",
    content:
      "SELECT * FROM clipboard_entries ORDER BY created_at DESC LIMIT 25;",
    imagePath: null,
    imageWidth: null,
    imageHeight: null,
    createdAt: Date.now() - 16 * 60_000,
    pinned: false,
    lastCopiedAt: null,
    copyCount: 1,
  },
  {
    id: 3,
    kind: "text",
    content: "https://v2.tauri.app/plugin/global-shortcut/",
    imagePath: null,
    imageWidth: null,
    imageHeight: null,
    createdAt: Date.now() - 38 * 60_000,
    pinned: false,
    lastCopiedAt: null,
    copyCount: 1,
  },
];

export function isTauriRuntime() {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function isProbablyBase64Image(value: string) {
  return /^[a-z0-9+/=\r\n]+$/i.test(value.trim()) && value.trim().length > 64;
}

export function resolveClipboardImageSrc(
  imagePath: string | null,
  content?: string | null,
) {
  const candidate = imagePath?.trim() || content?.trim() || "";
  if (!candidate) {
    return null;
  }

  if (candidate.startsWith("data:image/")) {
    return candidate;
  }

  if (isProbablyBase64Image(candidate)) {
    return `data:image/png;base64,${candidate.replace(/\s/g, "")}`;
  }

  if (/^(asset|blob|file|https?|tauri):\/\//i.test(candidate)) {
    return candidate;
  }

  if (!isTauriRuntime()) {
    return candidate;
  }

  return convertFileSrc(candidate);
}

async function invokeCommand<T>(
  command: string,
  args?: Record<string, unknown>,
) {
  if (!isTauriRuntime()) {
    throw new Error(
      "Desktop runtime unavailable. Open ClipStack with Tauri to use clipboard features.",
    );
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(command, args);
}

export async function desktopListen<T>(
  event: string,
  handler: (payload: T) => void,
) {
  if (!isTauriRuntime()) {
    return () => undefined;
  }

  const { listen } = await import("@tauri-apps/api/event");
  return listen<T>(event, (message) => handler(message.payload));
}

export async function hideOverlay() {
  if (!isTauriRuntime()) {
    return;
  }

  await invokeCommand("hide_overlay");
}

export async function getHistory() {
  if (!isTauriRuntime()) {
    return previewHistory;
  }

  return invokeCommand<ClipboardEntry[]>("get_history");
}

export async function getSettings() {
  if (!isTauriRuntime()) {
    return defaultSettings;
  }

  return invokeCommand<AppSettings>("get_settings");
}

export async function copyHistoryItem(id: number) {
  if (!isTauriRuntime()) {
    return;
  }

  await invokeCommand("copy_item", { id });
}

export async function pasteSnippet(content: string) {
  if (!isTauriRuntime()) {
    throw new Error("Pasting is only available in the desktop app runtime.");
  }

  await invokeCommand("paste_snippet", { content });
}

export async function toggleHistoryPin(id: number) {
  if (!isTauriRuntime()) {
    return;
  }

  await invokeCommand("toggle_pin", { id });
}

export async function deleteHistoryItem(id: number) {
  if (!isTauriRuntime()) {
    return;
  }

  await invokeCommand("delete_item", { id });
}

export async function clearUnpinnedHistory() {
  if (!isTauriRuntime()) {
    return;
  }

  await invokeCommand("clear_unpinned");
}

export async function updateSettings(settings: AppSettings) {
  if (!isTauriRuntime()) {
    return settings;
  }

  return invokeCommand<AppSettings>("update_settings", { settings });
}

export async function exportHistory(format: "json" | "csv") {
  if (!isTauriRuntime()) {
    throw new Error("Export is only available in the desktop app runtime.");
  }

  return invokeCommand<string>("export_history", { format });
}

export async function saveImageItem(id: number) {
  if (!isTauriRuntime()) {
    throw new Error("Saving images is only available in the desktop app runtime.");
  }

  return invokeCommand<string>("save_image_item", { id });
}

export async function revealImageItem(id: number) {
  if (!isTauriRuntime()) {
    throw new Error("Revealing files is only available in the desktop app runtime.");
  }

  await invokeCommand("reveal_image_item", { id });
}

export type RuntimeInfo = {
  version: string;
  safeMode: boolean;
  logPath: string;
  logDir: string;
};

/** Tells the backend that the overlay has painted and may be shown. */
export async function markOverlayReady() {
  if (!isTauriRuntime()) {
    return;
  }

  await invokeCommand("overlay_ready");
}

/** Renderer heartbeat consumed by the UI watchdog. */
export async function sendHeartbeat() {
  if (!isTauriRuntime()) {
    return;
  }

  await invokeCommand("heartbeat");
}

export async function fetchRuntimeInfo(): Promise<RuntimeInfo | null> {
  if (!isTauriRuntime()) {
    return null;
  }

  return invokeCommand<RuntimeInfo>("get_runtime_info");
}

export async function openLogsFolder() {
  if (!isTauriRuntime()) {
    return;
  }

  await invokeCommand("open_logs_folder");
}

export async function restartApplication() {
  if (!isTauriRuntime()) {
    return;
  }

  await invokeCommand("restart_app");
}

export const GITHUB_REPO = "Shripad735/ClipStack";

export type UpdateCheckResult = {
  status: "up-to-date" | "update-available";
  currentVersion: string;
  latestVersion: string;
  releaseUrl: string;
};

function parseVersion(value: string): number[] {
  return value
    .trim()
    .replace(/^v/i, "")
    .split(/[.+-]/)
    .map((part) => Number.parseInt(part, 10) || 0);
}

/** Returns a positive number when `latest` is newer than `current`. */
export function compareVersions(current: string, latest: string): number {
  const a = parseVersion(current);
  const b = parseVersion(latest);
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (b[i] ?? 0) - (a[i] ?? 0);
    if (diff !== 0) {
      return diff;
    }
  }
  return 0;
}

/** Checks GitHub's latest-release API and compares it with the running version. */
export async function checkForUpdates(
  currentVersion: string,
): Promise<UpdateCheckResult> {
  const response = await fetch(
    `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`,
    { headers: { Accept: "application/vnd.github+json" } },
  );
  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? "No published release found on GitHub yet."
        : `GitHub returned ${response.status} while checking for updates.`,
    );
  }

  const data = (await response.json()) as {
    tag_name?: unknown;
    html_url?: unknown;
  };
  const latestVersion = String(data.tag_name ?? "").replace(/^v/i, "");
  if (!latestVersion) {
    throw new Error("GitHub did not report a version for the latest release.");
  }
  const releaseUrl =
    typeof data.html_url === "string" && data.html_url
      ? data.html_url
      : `https://github.com/${GITHUB_REPO}/releases/latest`;

  return {
    status:
      compareVersions(currentVersion, latestVersion) > 0
        ? "update-available"
        : "up-to-date",
    currentVersion,
    latestVersion,
    releaseUrl,
  };
}

/** Opens a URL in the user's default browser (validated on the Rust side). */
export async function openExternalUrl(url: string) {
  if (!isTauriRuntime()) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }

  await invokeCommand("open_external_url", { url });
}

