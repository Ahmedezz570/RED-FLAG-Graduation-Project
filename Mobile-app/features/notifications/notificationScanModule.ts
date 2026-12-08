import { NativeModule, requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export type NotificationOutcome = 'flagged' | 'no-match' | 'no-text' | 'unavailable';

interface ScanWarning {
  source: string;
  reason: string;
  detectedAt: number;
}

interface NotificationCheck {
  source: string;
  outcome: NotificationOutcome;
  checkedAt: number;
}

export interface NotificationScanState {
  enabled: boolean;
  hasAccess: boolean;
  canAlert: boolean;
  connected: boolean;
  lastWarning: ScanWarning | null;
  lastCheck: NotificationCheck | null;
}

declare class NotificationScanModule extends NativeModule<{
  onScanStateChanged: () => void;
  onHistoryChanged: () => void;
}> {
  setSession(apiUrl: string, token: string | null): void;
  getState(): NotificationScanState;
  setEnabled(enabled: boolean): NotificationScanState;
  openAccessSettings(): void;
  getHistory(): Promise<string>;
  importManualHistory(entries: string): Promise<string>;
  addManualScan(entry: string): Promise<string>;
  clearHistory(): Promise<string>;
}

const nativeModule = Platform.OS === 'android'
  ? requireOptionalNativeModule<NotificationScanModule>('RedFlagNotificationScan')
  : null;

export const notificationScanModule = typeof nativeModule?.setSession === 'function' ? nativeModule : null;
