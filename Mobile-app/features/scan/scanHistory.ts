import type { ScanMode, ScanResult } from '../../types/types';
import type { NotificationOutcome } from '../notifications/notificationScanModule';
import { demoScanResults } from './mockScan';

export interface ManualScanDraft {
  mode: ScanMode;
  verdict: ScanResult['verdict'];
  completedAt: number;
  isDemo: boolean;
  hostname?: string;
  message?: string;
}

export interface ManualScanHistoryEntry extends ManualScanDraft {
  id: string | number;
  kind?: 'manual';
}

interface AutomaticScanHistoryEntry {
  id: string;
  kind: 'automatic';
  source: string;
  outcome: NotificationOutcome;
  completedAt: number;
  reason?: string;
  sender?: string;
  message?: string;
}

export type ScanHistoryEntry = ManualScanHistoryEntry | AutomaticScanHistoryEntry;

export type ScanHistoryCategory = 'scam' | 'risky' | 'safe' | 'unreadable';

export function getHistoryCategory(entry: ScanHistoryEntry): ScanHistoryCategory {
  if (entry.kind !== 'automatic') return entry.verdict === 'caution' ? 'scam' : 'safe';
  if (entry.outcome === 'no-text') return 'unreadable';
  return entry.outcome === 'flagged' ? 'risky' : 'safe';
}

export const MAX_HISTORY_ENTRIES = 20;

export const notificationOutcomeLabels: Record<NotificationOutcome, string> = {
  flagged: 'Possible scam',
  'no-match': 'No scam rule matched',
  'no-text': 'No readable notification text',
};

export type RecordScan = (
  mode: ScanMode,
  input: string,
  verdict: ScanResult['verdict'],
  isDemo: boolean,
) => void;

function isHistoryEntry(value: unknown): value is ScanHistoryEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  const { id, kind, completedAt } = entry;
  if (typeof completedAt !== 'number' || !Number.isFinite(completedAt) || Math.abs(completedAt) > 8.64e15) {
    return false;
  }
  if (entry.message !== undefined && typeof entry.message !== 'string') return false;
  if (kind === 'automatic') {
    return typeof id === 'string' && typeof entry.source === 'string' &&
      (entry.outcome === 'flagged' || entry.outcome === 'no-match' || entry.outcome === 'no-text') &&
      (entry.sender === undefined || typeof entry.sender === 'string') &&
      (entry.reason === undefined || typeof entry.reason === 'string');
  }

  return (kind === undefined || kind === 'manual') &&
    (typeof id === 'string' || (typeof id === 'number' && Number.isSafeInteger(id))) &&
    (entry.mode === 'message' || entry.mode === 'link') &&
    (entry.verdict === 'caution' || entry.verdict === 'no-flags') &&
    typeof entry.isDemo === 'boolean' &&
    (entry.hostname === undefined || typeof entry.hostname === 'string');
}

export function parseHistory(stored: string | null): ScanHistoryEntry[] {
  const data: unknown = stored ? JSON.parse(stored) : [];
  return Array.isArray(data) ? data.filter(isHistoryEntry).slice(0, MAX_HISTORY_ENTRIES) : [];
}

export function getHistoryDetails(entry: ScanHistoryEntry): { reason: string; nextStep: string } {
  if (entry.kind === 'automatic') {
    if (entry.outcome === 'flagged') {
      return {
        reason: entry.reason ?? 'A scam rule matched text in this notification.',
        nextStep: 'Verify the sender or website through an official channel before taking action.',
      };
    }
    if (entry.outcome === 'no-text') {
      return {
        reason: 'Android had no readable text available in this notification.',
        nextStep: 'Use a manual scan to check any message text or link you can safely copy.',
      };
    }
    return {
      reason: 'The available notification text did not match a scam rule.',
      nextStep: 'Double-check the source before sharing personal information.',
    };
  }
  if (entry.isDemo) return demoScanResults[entry.mode];

  // Scan responses can include excerpts from private inputs. History uses general guidance.
  return entry.verdict === 'caution'
    ? {
        reason: 'The scanner flagged this item for signs of a possible scam.',
        nextStep: 'Verify the sender or website through an official channel before taking action.',
      }
    : {
        reason: 'The scanner found no obvious signs of a scam in this item.',
        nextStep: 'Double-check the source before sharing personal information.',
      };
}
