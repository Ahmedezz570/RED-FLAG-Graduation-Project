import { StyleSheet, Text, View } from 'react-native';
import { dashboardColors } from '../../styles/tokens';

interface ScanStatProps {
  label: string;
  value: number | null;
  color: string;
  description?: string;
  wide?: boolean;
}

export const ScanStat = ({ label, value, color, description, wide }: ScanStatProps) => (
  <View
    accessible
    accessibilityLabel={value === null ? 'Loading ' + label.toLowerCase() : String(value) + ' ' + label.toLowerCase()}
    accessibilityHint={description}
    style={[styles.card, wide ? styles.wide : styles.column]}
  >
    <Text style={[styles.value, { color }]}>{value ?? '—'}</Text>
    <Text style={styles.label}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    minWidth: 0,
    minHeight: 69,
    borderRadius: 15,
    backgroundColor: dashboardColors.surface,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 2,
  },
  column: { flex: 1 },
  wide: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'flex-start', gap: 10, minHeight: 0, paddingHorizontal: 13 },
  value: { fontSize: 23, lineHeight: 27, fontWeight: '800', fontVariant: ['tabular-nums'] },
  label: { fontSize: 12, lineHeight: 17, fontWeight: '600', color: dashboardColors.muted },
});
