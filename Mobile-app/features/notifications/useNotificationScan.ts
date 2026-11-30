import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, Platform } from 'react-native';
import { notificationScanModule, type NotificationScanState } from './notificationScanModule';

const scanner = notificationScanModule;

export function useNotificationScan() {
  const [state, setState] = useState<NotificationScanState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const waitingForAccess = useRef(false);

  useEffect(() => {
    if (!scanner) return;

    const refresh = (returningToApp: boolean) => {
      try {
        const current = scanner.getState();
        if (returningToApp && waitingForAccess.current) {
          waitingForAccess.current = false;
          setState(current.hasAccess ? scanner.setEnabled(true) : current);
          setError(current.hasAccess ? null : 'Allow Red Flag in Notification access to turn on scanning.');
          return;
        }
        setState(returningToApp && current.enabled && !current.connected ? scanner.setEnabled(true) : current);
      } catch {
        setError('Couldn’t read notification scan settings.');
      }
    };

    const appState = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') refresh(true);
    });
    const scanChanges = scanner.addListener('onScanStateChanged', () => refresh(false));
    refresh(true);

    return () => {
      appState.remove();
      scanChanges.remove();
    };
  }, []);

  const toggle = (enabled: boolean) => {
    if (!scanner) return;
    setError(null);
    try {
      const current = scanner.getState();
      if (enabled && !current.hasAccess) {
        waitingForAccess.current = true;
        scanner.openAccessSettings();
        return;
      }
      waitingForAccess.current = false;
      setState(scanner.setEnabled(enabled));
    } catch {
      waitingForAccess.current = false;
      setError('Couldn’t update notification scanning. Try again.');
    }
  };

  const allowAlerts = async () => {
    if (!scanner) return;
    setError(null);
    try {
      if (Number(Platform.Version) >= 33) {
        const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
        if (result === PermissionsAndroid.RESULTS.DENIED) return;
      }

      const current = scanner.getState();
      setState(current);
      if (!current.canAlert) await Linking.openSettings();
    } catch {
      setError('Couldn’t open warning notification settings.');
    }
  };

  return { supported: scanner !== null, state, error, toggle, allowAlerts };
}
