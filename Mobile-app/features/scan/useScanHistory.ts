import { useEffect, useReducer, useState } from 'react';
import { AppState } from 'react-native';
import { notificationScanModule } from '../notifications/notificationScanModule';
import { ApiError, getErrorMessage, getScanHistory } from '../../services/api';
import { toHistoryEntry, type ScanHistoryEntry } from './scanHistory';

export interface ScanHistoryState {
  entries: ScanHistoryEntry[];
  error: string | null;
}

export function useScanHistory(token: string | null, onExpired: (token: string) => void) {
  const [stored, setStored] = useState<(ScanHistoryState & { token: string }) | null>(null);
  const [revision, refreshHistory] = useReducer((current: number) => current + 1, 0);

  useEffect(() => {
    if (!token) {
      setStored(null);
      return;
    }

    const controller = new AbortController();
    getScanHistory(token, controller.signal).then((items) => {
      if (controller.signal.aborted) return;
      const entries = items.flatMap((item) => {
        const entry = toHistoryEntry(item);
        return entry ? [entry] : [];
      });
      setStored({ token, entries, error: null });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) {
        onExpired(token);
        return;
      }
      setStored((previous) => ({
        token,
        entries: previous?.token === token ? previous.entries : [],
        error: getErrorMessage(error),
      }));
    });

    return () => controller.abort();
  }, [token, revision, onExpired]);

  useEffect(() => {
    if (!token) return;
    const notification = notificationScanModule?.addListener('onHistoryChanged', refreshHistory);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshHistory();
    });
    return () => {
      notification?.remove();
      appState.remove();
    };
  }, [token]);

  return { history: stored?.token === token ? stored : null, refreshHistory };
}
