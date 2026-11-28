import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../atoms/Icon';
import { colors } from '../../styles/tokens';
import type { TabItemProps } from '../../types/types';

export const TabItem = ({ label, icon, active, onPress }: TabItemProps) => (
  <Pressable
    accessibilityRole="tab"
    accessibilityState={{ selected: active }}
    onPress={onPress}
    style={styles.item}
  >
    <View style={[styles.pill, active && styles.pillActive]}>
      <Icon name={icon} size={22} color={active ? colors.primary : colors.muted} />
    </View>
    <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  item: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 6 },
  pill: {
    width: 56,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: { backgroundColor: '#e4f0f2' },
  label: { fontSize: 12, color: colors.muted, fontWeight: '500' },
  labelActive: { color: colors.primary, fontWeight: '700' },
});
