import { StyleSheet, Text } from 'react-native';
import { colors } from '../../styles/tokens';
import type { ScanResult } from '../../types/types';

interface ScanVerdictProps {
  verdict: ScanResult['verdict'];
  heading?: boolean;
}

export const ScanVerdict = ({ verdict, heading }: ScanVerdictProps) => (
  <Text
    accessibilityRole={heading ? 'header' : undefined}
    style={[styles.label, heading && styles.heading, verdict === 'caution' && styles.caution]}
  >
    {verdict === 'caution' ? 'Likely scam' : 'No obvious red flags'}
  </Text>
);

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', color: colors.primary },
  heading: { fontSize: 22 },
  caution: { color: colors.error },
});
