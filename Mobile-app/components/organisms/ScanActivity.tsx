import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { getHistoryCategory, type ScanHistoryEntry } from '../../features/scan/scanHistory';
import { dashboardColors, space } from '../../styles/tokens';
import { ScanStat } from '../molecules/ScanStat';

const resultStats = [
  { key: 'scam', label: 'Scam', color: dashboardColors.scam, description: 'Checks marked likely scam.' },
  { key: 'risky', label: 'Risky', color: dashboardColors.risky, description: 'Notifications flagged by an automatic check.' },
  { key: 'safe', label: 'Safe', color: dashboardColors.safe, description: 'Checks that returned no flags.' },
] as const;

export const ScanActivity = ({ entries }: { entries: ScanHistoryEntry[] | null }) => {
  const { width, fontScale } = useWindowDimensions();
  const stackTotal = width < 350 || fontScale > 1.2;
  const counts = { scam: 0, risky: 0, safe: 0 };
  for (const entry of entries ?? []) {
    const category = getHistoryCategory(entry);
    if (category !== 'unreadable') counts[category]++;
  }
  const scanned = (
    <ScanStat label="Scanned" value={entries ? counts.scam + counts.risky + counts.safe : null}
      color={dashboardColors.accent} description="Completed checks with a result in recent history." wide={stackTotal} />
  );

  return (
    <View style={styles.section}>
      {stackTotal && scanned}
      <View style={styles.row}>
        {!stackTotal && scanned}
        {resultStats.map(({ key, label, color, description }) => (
          <ScanStat key={key} label={label} color={color} description={description} value={entries ? counts[key] : null} />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: space.s1 },
  row: { flexDirection: 'row', gap: space.s1 },
});
