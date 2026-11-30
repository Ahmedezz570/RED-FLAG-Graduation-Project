import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getHistoryCategory, getHistoryDetails, notificationOutcomeLabels, type ScanHistoryEntry } from '../../features/scan/scanHistory';
import { dashboardColors, space } from '../../styles/tokens';
import { Icon } from '../atoms/Icon';

interface ScanHistoryItemProps {
  entry: ScanHistoryEntry;
  expanded: boolean;
  onToggle: () => void;
}

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const day = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

const outcomes = {
  scam: { label: 'Likely scam', icon: 'alert', color: dashboardColors.scam, background: dashboardColors.scamSoft },
  risky: { label: 'Risky', icon: 'alert', color: dashboardColors.risky, background: dashboardColors.riskySoft },
  safe: { label: 'No flags', icon: 'check', color: dashboardColors.safe, background: dashboardColors.safeSoft },
  unreadable: { label: 'No text', icon: 'info', color: dashboardColors.muted, background: dashboardColors.accentSoft },
} as const;

export const ScanHistoryItem = ({ entry, expanded, onToggle }: ScanHistoryItemProps) => {
  const automatic = entry.kind === 'automatic';
  const title = automatic ? entry.sender || entry.source : entry.mode === 'message' ? 'Message check' : 'Link check';
  const origin = automatic ? `${entry.source} · Automatic` : entry.isDemo ? 'Manual · Demo' : 'Manual';
  const caption = !automatic && entry.hostname ? `${origin} · ${entry.hostname}` : origin;
  const outcome = outcomes[getHistoryCategory(entry)];
  const scannedAt = new Date(entry.completedAt);
  const when = (scannedAt.toDateString() === new Date().toDateString() ? time : day).format(scannedAt);
  const details = expanded ? getHistoryDetails(entry) : null;

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={expanded}
        onPress={onToggle}
        style={({ pressed }) => [styles.summary, pressed && styles.pressed]}
      >
        <View aria-hidden style={[styles.icon, { backgroundColor: outcome.background }]}>
          <Icon name={outcome.icon} size={18} color={outcome.color} />
        </View>
        <View style={styles.content}>
          <Text numberOfLines={1} style={styles.title}>{title}</Text>
          {entry.message && <Text numberOfLines={2} style={styles.preview}>{entry.message}</Text>}
          <Text numberOfLines={1} style={styles.meta}>{caption}</Text>
        </View>
        <View style={styles.status}>
          <View style={styles.dateLine}>
            <Text accessibilityLabel={dateTime.format(entry.completedAt)} style={styles.meta}>{when}</Text>
            <View aria-hidden style={expanded && styles.expandedIcon}>
              <Icon name="chevron-down" size={12} color={dashboardColors.muted} />
            </View>
          </View>
          <Text
            accessibilityLabel={automatic ? notificationOutcomeLabels[entry.outcome] : undefined}
            style={[styles.outcome, { color: outcome.color, backgroundColor: outcome.background }]}
          >
            {outcome.label}
          </Text>
        </View>
      </Pressable>

      {details && (
        <View style={styles.details}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.meta}>{caption}</Text>
          <Text style={styles.meta}>{dateTime.format(scannedAt)}</Text>
          {(automatic || entry.mode === 'message') && (
            <>
              <Text style={styles.label}>Message</Text>
              <Text selectable={!!entry.message} style={styles.body}>
                {entry.message ?? 'Message text wasn’t saved for this scan.'}
              </Text>
            </>
          )}
          <Text style={styles.label}>Why this result</Text>
          <Text style={styles.body}>{details.reason}</Text>
          <Text style={styles.label}>What to do next</Text>
          <Text style={styles.body}>{details.nextStep}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 16, backgroundColor: dashboardColors.surface },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 67,
    gap: 10,
    padding: 11,
    borderRadius: 16,
  },
  pressed: { backgroundColor: dashboardColors.accentSoft },
  icon: { width: 39, height: 39, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, minWidth: 0, gap: 2 },
  title: { color: dashboardColors.text, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  preview: { color: dashboardColors.text, fontSize: 13, lineHeight: 18 },
  status: { alignItems: 'flex-end', gap: 3 },
  dateLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  outcome: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, fontSize: 11, lineHeight: 15, fontWeight: '700' },
  meta: { color: dashboardColors.muted, fontSize: 11, lineHeight: 16 },
  expandedIcon: { transform: [{ rotate: '180deg' }] },
  details: { gap: space.s1, padding: space.s2, borderTopWidth: 1, borderColor: dashboardColors.border },
  label: { color: dashboardColors.text, fontSize: 13, fontWeight: '700' },
  body: { color: dashboardColors.text, fontSize: 14, lineHeight: 20 },
});
