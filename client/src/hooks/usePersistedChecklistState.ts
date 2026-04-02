import { useCallback } from "react";

type ItemStatus = "yes" | "no" | "unchecked";

interface ChecklistPersistedState {
  statuses: Record<string, ItemStatus>;
  notes: Record<string, string>;
  generalNotes: string;
}

interface BombCheckPersistedState {
  note: string;
}

type ChecklistType = "opening" | "closing" | "bombcheck";

function storageKey(marketId: string, date: string, type: ChecklistType): string {
  return `checklist_${marketId}_${date}_${type}`;
}

function readFromStorage<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeToStorage<T>(key: string, value: T): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
  }
}

function removeFromStorage(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
  }
}

export function useChecklistPersistence(marketId: string | undefined, date: string) {
  const getPersistedChecklist = useCallback(
    (type: "opening" | "closing"): ChecklistPersistedState | null => {
      if (!marketId || !date) return null;
      return readFromStorage<ChecklistPersistedState>(storageKey(marketId, date, type));
    },
    [marketId, date]
  );

  const persistChecklist = useCallback(
    (
      type: "opening" | "closing",
      statuses: Record<string, ItemStatus>,
      notes: Record<string, string>,
      generalNotes: string
    ) => {
      if (!marketId || !date) return;
      writeToStorage<ChecklistPersistedState>(storageKey(marketId, date, type), {
        statuses,
        notes,
        generalNotes,
      });
    },
    [marketId, date]
  );

  const clearPersistedChecklist = useCallback(
    (type: "opening" | "closing") => {
      if (!marketId || !date) return;
      removeFromStorage(storageKey(marketId, date, type));
    },
    [marketId, date]
  );

  const getPersistedBombCheckNote = useCallback((): string | null => {
    if (!marketId || !date) return null;
    const data = readFromStorage<BombCheckPersistedState>(storageKey(marketId, date, "bombcheck"));
    return data?.note ?? null;
  }, [marketId, date]);

  const persistBombCheckNote = useCallback(
    (note: string) => {
      if (!marketId || !date) return;
      if (note.trim()) {
        writeToStorage<BombCheckPersistedState>(storageKey(marketId, date, "bombcheck"), { note });
      } else {
        removeFromStorage(storageKey(marketId, date, "bombcheck"));
      }
    },
    [marketId, date]
  );

  const clearPersistedBombCheckNote = useCallback(() => {
    if (!marketId || !date) return;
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
