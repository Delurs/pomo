import type { TimerMode, FocusSessionRecord } from "../types/pomo";

export interface TimerCheckpoint {
  version: 1;
  userId: string;
  mode: TimerMode;
  timeLeft: number;
  sessionTotalDuration: number;
  customDuration: number;
  hasStarted: boolean;
  wasRunning: boolean;
  totalSessions: number;
  taskCompletedSessions: number;
  targetSessions: number;
  activeTaskId: string | null;
  activeTaskTitle: string | null;
  savedAt: number;
}

const STORAGE_PREFIX = "pomocia_timer_checkpoint_v1_";
const MAX_CHECKPOINT_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

function getStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

export function saveTimerCheckpoint(checkpoint: TimerCheckpoint): void {
  if (!checkpoint.userId || checkpoint.userId === "guest") return;
  try {
    localStorage.setItem(
      getStorageKey(checkpoint.userId),
      JSON.stringify(checkpoint)
    );
  } catch (err) {
    console.warn("Unable to persist timer checkpoint:", err);
  }
}

export function loadTimerCheckpoint(userId: string): TimerCheckpoint | null {
  if (!userId || userId === "guest") return null;
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<TimerCheckpoint>;
    if (
      parsed.version !== 1 ||
      parsed.userId !== userId ||
      typeof parsed.savedAt !== "number" ||
      typeof parsed.timeLeft !== "number"
    ) {
      clearTimerCheckpoint(userId);
      return null;
    }

    // Expire stale checkpoints older than 24 hours
    if (Date.now() - parsed.savedAt > MAX_CHECKPOINT_AGE_MS) {
      clearTimerCheckpoint(userId);
      return null;
    }

    const hasMeaningfulProgress =
      (parsed.totalSessions ?? 0) > 0 ||
      (parsed.taskCompletedSessions ?? 0) > 0 ||
      Boolean(parsed.hasStarted) ||
      Boolean(parsed.activeTaskId);

    if (!hasMeaningfulProgress) {
      return null;
    }

    return {
      version: 1,
      userId,
      mode: parsed.mode || "focus",
      timeLeft: Math.max(0, Math.floor(parsed.timeLeft)),
      sessionTotalDuration: Math.max(1, Math.floor(parsed.sessionTotalDuration ?? 25 * 60)),
      customDuration: Math.max(1, Math.floor(parsed.customDuration ?? 25 * 60)),
      hasStarted: Boolean(parsed.hasStarted),
      wasRunning: Boolean(parsed.wasRunning),
      totalSessions: Math.max(0, Math.floor(parsed.totalSessions ?? 0)),
      taskCompletedSessions: Math.max(0, Math.floor(parsed.taskCompletedSessions ?? 0)),
      targetSessions: Math.max(1, Math.floor(parsed.targetSessions ?? 1)),
      activeTaskId: parsed.activeTaskId ?? null,
      activeTaskTitle: parsed.activeTaskTitle ?? null,
      savedAt: parsed.savedAt,
    };
  } catch {
    clearTimerCheckpoint(userId);
    return null;
  }
}

export function clearTimerCheckpoint(userId: string | null): void {
  if (!userId || userId === "guest") return;
  try {
    localStorage.removeItem(getStorageKey(userId));
  } catch {
    // Ignore storage removal errors
  }
}

const FOCUS_SESSIONS_PREFIX = "pomocia_focus_sessions_v1_";

export function loadFocusSessions(userId: string): FocusSessionRecord[] {
  if (!userId || userId === "guest") return [];
  try {
    const raw = localStorage.getItem(`${FOCUS_SESSIONS_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFocusSessions(
  userId: string,
  sessions: FocusSessionRecord[]
): void {
  if (!userId || userId === "guest") return;
  try {
    localStorage.setItem(
      `${FOCUS_SESSIONS_PREFIX}${userId}`,
      JSON.stringify(sessions)
    );
  } catch (err) {
    console.warn("Unable to persist focus sessions:", err);
  }
}
