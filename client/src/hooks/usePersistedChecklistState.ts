import { useCallback, useRef, useEffect } from "react";
import { getDraft, putDraft, deleteDraft } from "@/lib/offline/db";

type ItemStatus = "yes" | "no" | "unchecked";

interface ChecklistPersistedState {
  statuses: Record<string, ItemStatus>;
  notes: Record<string, string>;
  generalNotes: string;
}

interface BombCheckPersistedState {
  note: string;
}

type ChecklistType = "opening" | "closing" | "packdown" | "bombcheck";

function storageKey(marketId: string, date: string, type: ChecklistType): string {
  return `checklist_${marketId}_${date}_${type}`;
}

function isValidItemStatus(v: unknown): v is ItemStatus {
  return v === "yes" || v === "no" || v === "unchecked";
}

function isValidChecklistState(data: unknown): data is ChecklistPersistedState {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  if (typeof d.statuses !== "object" || d.statuses === null) return false;
  if (typeof d.notes !== "object" || d.notes === null) return false;
  if (typeof d.generalNotes !== "string") return false;
  for (const v of Object.values(d.statuses as Record<string, unknown>)) {
    if (!isValidItemStatus(v)) return false;
  }
  for (const v of Object.values(d.notes as Record<string, unknown>)) {
    if (typeof v !== "string") return false;
  }
  return true;
}

function isValidBombCheckState(data: unknown): data is BombCheckPersistedState {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return typeof d.note === "string";
}

function readFromStorage<T>(key: string, validator?: (data: unknown) => data is T): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (validator && !validator(parsed)) {
      sessionStorage.removeItem(key);
      return null;
    }
    return parsed as T;
  } catch {
    try { sessionStorage.removeItem(key); } catch {}
    return null;
  }
}

function writeToStorage<T>(key: string, value: T): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
  }
  void putDraft(key, value).catch(() => {});
}

function removeFromStorage(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
  }
  void deleteDraft(key).catch(() => {});
}

export function useChecklistPersistence(marketId: string | undefined, date: string) {
  useEffect(() => {
    if (!marketId || !date) return;
    let cancelled = false;
    const types: ChecklistType[] = ["opening", "closing", "packdown", "bombcheck"];
    (async () => {
      for (const type of types) {
        const key = storageKey(marketId, date, type);
        try {
          if (sessionStorage.getItem(key)) continue;
          const fromIdb = await getDraft(key);
          if (cancelled) return;
          if (fromIdb !== undefined) {
            sessionStorage.setItem(key, JSON.stringify(fromIdb));
          }
        } catch {}
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [marketId, date]);

  const getPersistedChecklist = useCallback(
    (type: "opening" | "closing" | "packdown"): ChecklistPersistedState | null => {
      if (!marketId || !date) return null;
      return readFromStorage<ChecklistPersistedState>(
        storageKey(marketId, date, type),
        isValidChecklistState
      );
    },
    [marketId, date]
  );

  const debounceTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    const timers = debounceTimers.current;
    return () => {
      for (const t of Object.values(timers)) clearTimeout(t);
    };
  }, []);

  const persistChecklist = useCallback(
    (
      type: "opening" | "closing" | "packdown",
      statuses: Record<string, ItemStatus>,
      notes: Record<string, string>,
      generalNotes: string
    ) => {
      if (!marketId || !date) return;
      const timerKey = `checklist_${type}`;
      if (debounceTimers.current[timerKey]) {
        clearTimeout(debounceTimers.current[timerKey]);
      }
      debounceTimers.current[timerKey] = setTimeout(() => {
        writeToStorage<ChecklistPersistedState>(storageKey(marketId, date, type), {
          statuses,
          notes,
          generalNotes,
        });
      }, 750);
    },
    [marketId, date]
  );

  const clearPersistedChecklist = useCallback(
    (type: "opening" | "closing" | "packdown") => {
      if (!marketId || !date) return;
      const timerKey = `checklist_${type}`;
      if (debounceTimers.current[timerKey]) {
        clearTimeout(debounceTimers.current[timerKey]);
      }
      removeFromStorage(storageKey(marketId, date, type));
    },
    [marketId, date]
  );

  const getPersistedBombCheckNote = useCallback((): string | null => {
    if (!marketId || !date) return null;
    const data = readFromStorage<BombCheckPersistedState>(
      storageKey(marketId, date, "bombcheck"),
      isValidBombCheckState
    );
    return data?.note ?? null;
  }, [marketId, date]);

  const persistBombCheckNote = useCallback(
    (note: string) => {
      if (!marketId || !date) return;
      const timerKey = "bombcheck";
      if (debounceTimers.current[timerKey]) {
        clearTimeout(debounceTimers.current[timerKey]);
      }
      debounceTimers.current[timerKey] = setTimeout(() => {
        if (note.trim()) {
          writeToStorage<BombCheckPersistedState>(storageKey(marketId, date, "bombcheck"), { note });
        } else {
          removeFromStorage(storageKey(marketId, date, "bombcheck"));
        }
      }, 750);
    },
    [marketId, date]
  );

  const clearPersistedBombCheckNote = useCallback(() => {
    if (!marketId || !date) return;
    const timerKey = "bombcheck";
    if (debounceTimers.current[timerKey]) {
      clearTimeout(debounceTimers.current[timerKey]);
    }
    removeFromStorage(storageKey(marketId, date, "bombcheck"));
  }, [marketId, date]);

  return {
    getPersistedChecklist,
    persistChecklist,
    clearPersistedChecklist,
    getPersistedBombCheckNote,
    persistBombCheckNote,
    clearPersistedBombCheckNote,
  };
}
