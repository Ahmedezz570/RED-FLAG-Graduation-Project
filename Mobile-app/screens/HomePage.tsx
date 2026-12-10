import { StyleSheet, Text, View } from 'react-native';
import { ScanAction } from '../components/molecules/ScanAction';
import { NotificationScanSettings } from '../components/organisms/NotificationScanSettings';
import { RecentScans } from '../components/organisms/RecentScans';
import { ScanActivity } from '../components/organisms/ScanActivity';
import { DashboardTemplate } from '../components/templates/DashboardTemplate';
import type { ScanHistoryState } from '../features/scan/useScanHistory';
import { dashboardColors, space } from '../styles/tokens';
import type { ScanMode } from '../types/types';

interface HomePageProps {
  name: string;
  onScan: (mode: ScanMode) => void;
  history: ScanHistoryState | null;
  onRetryHistory?: () => void;
}

export const HomePage = ({ name, onScan, history, onRetryHistory }: HomePageProps) => (
  <DashboardTemplate firstName={name.trim().split(/\s+/)[0]}>
    <NotificationScanSettings />
    <ScanActivity entries={history?.entries ?? null} />
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>Scan something</Text>
      <View style={styles.actions}>
        <ScanAction
          icon="message"
          title="Check a message"
          description="Scan pasted text"
          onPress={() => onScan('message')}
        />
        <ScanAction
          icon="link"
          title="Check a link"
          description="Scan a website URL"
          onPress={() => onScan('link')}
        />
      </View>
    </View>
    <RecentScans history={history} onRetry={onRetryHistory} />
  </DashboardTemplate>
);

const styles = StyleSheet.create({
  section: { gap: space.s1 },
  heading: { color: dashboardColors.text, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10 },
});
