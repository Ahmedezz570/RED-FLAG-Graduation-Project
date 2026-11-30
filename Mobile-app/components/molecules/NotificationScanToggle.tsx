import { StyleSheet, Switch, Text, View } from 'react-native';
import { colors, dashboardColors } from '../../styles/tokens';
import { Icon } from '../atoms/Icon';

const switchLabel = 'Automatic notification scan';

interface NotificationScanToggleProps {
  title: string;
  enabled: boolean;
  disabled: boolean;
  description: string;
  onToggle: (enabled: boolean) => void;
}

export const NotificationScanToggle = ({ title, enabled, disabled, description, onToggle }: NotificationScanToggleProps) => (
  <View style={styles.row}>
    <View aria-hidden pointerEvents="none" style={styles.tint} />
    <View aria-hidden style={styles.icon}>
      <Icon name="shield" size={21} color={colors.onPrimary} />
    </View>
    <View style={styles.copy}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
    <Switch
      accessibilityLabel={switchLabel}
      value={enabled}
      disabled={disabled}
      onValueChange={onToggle}
      trackColor={{ false: '#7688a3', true: dashboardColors.switchOn }}
    />
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 88,
    paddingVertical: 14,
    paddingHorizontal: 13,
    borderRadius: 20,
    backgroundColor: dashboardColors.banner,
    overflow: 'hidden',
  },
  tint: {
    position: 'absolute',
    top: -65,
    right: -90,
    width: 272,
    height: 245,
    borderRadius: 140,
    backgroundColor: dashboardColors.bannerTint,
  },
  icon: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontSize: 17, lineHeight: 22, fontWeight: '800', color: colors.onPrimary },
  description: { fontSize: 12, lineHeight: 17, color: dashboardColors.bannerText },
});
