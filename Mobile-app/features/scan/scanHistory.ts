import type { ApiScanHistoryEntry } from '../../services/api';
import type { ScanMode, ScanResult } from '../../types/types';

export interface ScanHistoryEntry extends ScanResult {
  id: string;
  mode: ScanMode;
  source: string;
  automatic: boolean;
  completedAt: number;
  input: string;
}

export type ScanHistoryCategory = 'scam' | 'risky' | 'safe';

export function getHistoryCategory(entry: ScanHistoryEntry): ScanHistoryCategory {
  if (entry.verdict === 'no-flags') return 'safe';
  return entry.automatic ? 'risky' : 'scam';
}

export function toScanResult(value: unknown): ScanResult | null {
  if (!value || typeof value !== 'object' || !('is_scam' in value) || typeof value.is_scam !== 'boolean') {
    return null;
  }
  const flagged = value.is_scam;
  const reason = 'reason' in value && typeof value.reason === 'string' ? value.reason.trim() : '';
  return {
    verdict: flagged ? 'caution' : 'no-flags',
    reason: reason || (flagged ? 'The scanner flagged signs of a possible scam.' : 'The scanner found no obvious scam signals.'),
    nextStep: flagged
      ? 'Verify the sender or website through an official channel before taking action.'
      : 'Double-check the source before sharing personal information.',
  };
}

export function toHistoryEntry(entry: ApiScanHistoryEntry): ScanHistoryEntry | null {
  if (!entry || typeof entry._id !== 'string' || typeof entry.input !== 'string' ||
      (entry.type !== 'message' && entry.type !== 'url')) return null;
  const completedAt = Date.parse(entry.createdAt);
  const scan = toScanResult(entry.result);
  if (!scan || !Number.isFinite(completedAt)) return null;
  return {
    ...scan,
    id: entry._id,
    mode: entry.type === 'message' ? 'message' : 'link',
    source: entry.source,
    automatic: Boolean(entry.notificationId),
    completedAt,
    input: entry.input,
  };
}
