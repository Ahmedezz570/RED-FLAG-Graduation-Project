import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ScanHistoryEntry } from '../../features/scan/scanHistory';
import type { ScanHistoryState } from '../../features/scan/useScanHistory';
import { dashboardColors, space } from '../../styles/tokens';
import { Button } from '../atoms';
import { ScanHistoryItem } from '../molecules/ScanHistoryItem';

interface RecentScansProps {
  history: ScanHistoryState | null;
  onRetry?: () => void;
}

const PREVIEW_COUNT = 3;

export const RecentScans = ({ history, onRetry }: RecentScansProps) => {
  const [expandedId, setExpandedId] = useState<ScanHistoryEntry['id'] | null>(null);
  const [showAll, setShowAll] = useState(false);
  const entries = history?.entries ?? [];
  const canExpand = entries.length > PREVIEW_COUNT;
  const visibleEntries = showAll ? entries : entries.slice(0, PREVIEW_COUNT);

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Recent scans</Text>
        <View style={styles.actions}>
          {canExpand && (
            <Button title={showAll ? 'Show less' : 'See all'} variant="link" onPress={() => {
              setExpandedId(null);
              setShowAll((current) => !current);
            }} />
          )}
        </View>
      </View>

      {history?.error && (
        <View>
          <Text accessibilityRole="alert" style={styles.error}>{history.error}</Text>
          {onRetry && <Button title="Retry history" variant="link" onPress={onRetry} />}
        </View>
      )}

      {entries.length === 0 && !history?.error && (
        <Text style={styles.empty}>
          {history ? 'Your completed scans will appear here.' : 'Loading scan history…'}
        </Text>
      )}

      {visibleEntries.map((entry) => (
        <ScanHistoryItem
          key={entry.id}
          entry={entry}
          expanded={expandedId === entry.id}
          onToggle={() => setExpandedId((current) => current === entry.id ? null : entry.id)}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: space.s1 },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.s1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  title: { color: dashboardColors.text, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  empty: {
    color: dashboardColors.muted,
    fontSize: 13,
    lineHeight: 20,
    padding: space.s2,
    borderRadius: 16,
    backgroundColor: dashboardColors.surface,
  },
  error: { color: dashboardColors.scam, fontSize: 14, lineHeight: 20 },
});
