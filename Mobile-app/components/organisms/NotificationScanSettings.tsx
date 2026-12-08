import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNotificationScan } from '../../features/notifications/useNotificationScan';
import { dashboardColors, space } from '../../styles/tokens';
import { Button } from '../atoms';
import { NotificationScanToggle } from '../molecules/NotificationScanToggle';

const scanDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
const checkOutcome = {
  'no-match': 'The scan found no obvious scam signals.',
  'no-text': 'Android provided no notification text to check.',
  flagged: 'Suspicious text flagged.',
  unavailable: 'The AI scanner could not be reached.',
};

export const NotificationScanSettings = () => {
  const [detailsShown, setDetailsShown] = useState(false);
  const { supported, state, error, toggle, allowAlerts } = useNotificationScan();
  const enabled = state?.enabled ?? false;
  const warning = state?.lastWarning;
  const check = state?.lastCheck;
  const connected = state?.connected ?? false;
  const title = enabled ? (connected ? 'Protection is on' : 'Starting protection') : 'Protection is off';
  let description = 'Send notification text to Red Flag for scanning and save results to your account.';
  if (!supported) description = 'Available in the standalone Android app.';
  else if (enabled) description = connected ? 'Listening for notifications' : 'Waiting for Android to connect';

  return (
    <View style={styles.section}>
      <NotificationScanToggle
        title={title}
        enabled={enabled}
        disabled={!supported || !state}
        description={description}
        onToggle={toggle}
      />

      {enabled && !state?.canAlert && (
        <View style={styles.permission}>
          <Button title="Allow warning notifications" variant="link" onPress={allowAlerts} />
        </View>
      )}

      {error && <Text accessibilityRole="alert" style={styles.alert}>{error}</Text>}

      {(check || warning) && (
        <View style={styles.info}>
          <Button title={detailsShown ? 'Hide protection details' : 'Protection details'} variant="link"
            onPress={() => setDetailsShown((current) => !current)} />
          {detailsShown && check && (
            <View accessibilityLiveRegion="polite" style={styles.details}>
              <Text style={styles.body}>Latest notification from {check.source}</Text>
              <Text style={styles.description}>{checkOutcome[check.outcome]}</Text>
              <Text style={styles.description}>{scanDate.format(check.checkedAt)}</Text>
            </View>
          )}
          {detailsShown && warning && (
            <View accessibilityLiveRegion="polite" style={styles.details}>
              <Text style={styles.alert}>Possible scam in {warning.source}</Text>
              <Text style={styles.body}>{warning.reason}</Text>
              <Text style={styles.description}>{scanDate.format(warning.detectedAt)}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: 4 },
  permission: { alignItems: 'flex-start', paddingHorizontal: 5 },
  info: { alignItems: 'flex-start', gap: 4, paddingHorizontal: 5 },
  details: { alignSelf: 'stretch', backgroundColor: dashboardColors.surface, borderRadius: 12, padding: space.s1, gap: 2 },
  alert: { fontSize: 13, lineHeight: 19, fontWeight: '700', color: dashboardColors.scam },
  body: { fontSize: 13, lineHeight: 19, color: dashboardColors.text },
  description: { fontSize: 12, lineHeight: 18, color: dashboardColors.muted },
});
