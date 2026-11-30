import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dashboardColors } from '../../styles/tokens';
import type { IconName } from '../../types/types';
import { Icon } from '../atoms/Icon';

interface ScanActionProps {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
}

export const ScanAction = ({ icon, title, description, onPress }: ScanActionProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={title}
    accessibilityHint={description}
    onPress={onPress}
    style={({ pressed }) => [styles.card, pressed && styles.pressed]}
  >
    <View aria-hidden style={styles.icon}>
      <Icon name={icon} size={18} color={dashboardColors.accent} />
    </View>
    <View style={styles.content}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 9,
    padding: 13,
    borderRadius: 16,
    backgroundColor: dashboardColors.surface,
  },
  pressed: { backgroundColor: dashboardColors.accentSoft },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: dashboardColors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { gap: 2 },
  title: { color: dashboardColors.text, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  description: { color: dashboardColors.muted, fontSize: 12, lineHeight: 17 },
});
