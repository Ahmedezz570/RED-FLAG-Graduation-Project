import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { notificationScanModule as nativeHistory } from '../notifications/notificationScanModule';
import { MAX_HISTORY_ENTRIES, parseHistory, type ManualScanDraft, type RecordScan, type ScanHistoryEntry } from './scanHistory';

const STORAGE_KEY = '@red-flag/scan-history/v1';

export interface ScanHistoryState {
  entries: ScanHistoryEntry[];
  error: 'read' | 'write' | null;
}

async function readHistory(): Promise<ScanHistoryState> {
  if (!nativeHistory) {
    try {
      return { entries: parseHistory(await AsyncStorage.getItem(STORAGE_KEY)), error: null };
    } catch {
      return { entries: [], error: 'read' };
    }
  }

  let error: ScanHistoryState['error'] = null;
  try {
    const previous = await AsyncStorage.getItem(STORAGE_KEY);
    if (previous !== null) {
      const manual = parseHistory(previous).filter((entry) => entry.kind !== 'automatic');
      await nativeHistory.importManualHistory(JSON.stringify(manual));
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    error = 'read';
  }
  try {
    return { entries: parseHistory(await nativeHistory.getHistory()), error };
  } catch {
    return { entries: [], error: 'read' };
  }
}

async function applyChange(current: ScanHistoryState, scan: ManualScanDraft | null): Promise<ScanHistoryState> {
  if (nativeHistory) {
    try {
      const stored = scan
        ? await nativeHistory.addManualScan(JSON.stringify(scan))
        : await nativeHistory.clearHistory();
      const entries = parseHistory(stored);
      if (!scan) {
        try {
          await AsyncStorage.removeItem(STORAGE_KEY);
        } catch {
          return { entries, error: 'write' };
        }
      }
      return { entries, error: null };
    } catch {
      return { ...current, error: 'write' };
    }
  }

  const newestId = current.entries[0]?.id;
  const entries: ScanHistoryEntry[] = scan ? [
    { ...scan, id: (typeof newestId === 'number' ? newestId : 0) + 1, kind: 'manual' },
    ...current.entries.slice(0, MAX_HISTORY_ENTRIES - 1),
  ] : [];

  if (scan && current.error === 'read') return { entries, error: 'read' };
  try {
    if (entries.length) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    else await AsyncStorage.removeItem(STORAGE_KEY);
    return { entries, error: null };
  } catch {
    return { entries: entries.length ? entries : current.entries, error: 'write' };
  }
}

export function useScanHistory() {
  const [history, setHistory] = useState<ScanHistoryState | null>(null);
  const queue = useRef<Promise<ScanHistoryState> | null>(null);

  const load = useCallback(() => {
    queue.current ??= readHistory().then((initial) => {
      setHistory(initial);
      return initial;
    });
    return queue.current;
  }, []);

  const enqueue = useCallback((operation: (current: ScanHistoryState) => Promise<ScanHistoryState>) => {
    // Keep refreshes and user actions ordered behind the initial import.
    queue.current = load().then(operation).then((next) => {
      setHistory(next);
      return next;
    });
  }, [load]);

  useEffect(() => {
    void load();
    if (!nativeHistory) return;

    const scanner = nativeHistory;
    const refresh = () => enqueue(async (current) => {
      try {
        return { ...current, entries: parseHistory(await scanner.getHistory()) };
      } catch {
        return { ...current, error: 'read' };
      }
    });
    const checks = scanner.addListener('onScanStateChanged', refresh);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      checks.remove();
      appState.remove();
    };
  }, [enqueue, load]);

  const recordScan = useCallback<RecordScan>((mode, input, verdict, isDemo) => {
    const completedAt = Date.now();
    // The scan form validates the URL before submitting it.
    const hostname = mode === 'link' ? new URL(input).hostname || undefined : undefined;

    const message = mode === 'message' ? input : undefined;
    const scan = { mode, verdict, completedAt, isDemo, hostname, message };
    enqueue((current) => applyChange(current, scan));
  }, [enqueue]);

  const clearHistory = useCallback(() => enqueue((current) => applyChange(current, null)), [enqueue]);

  return { history, recordScan, clearHistory };
}
