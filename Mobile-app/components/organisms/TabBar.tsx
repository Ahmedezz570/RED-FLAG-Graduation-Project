import { StyleSheet, View } from 'react-native';
import { TabItem } from '../molecules/TabItem';
import { colors } from '../../styles/tokens';
import type { TabBarProps } from '../../types/types';

const TABS = [
  { name: 'home', label: 'Home', icon: 'home' },
  { name: 'scan', label: 'Scan', icon: 'scan' },
  { name: 'profile', label: 'Profile', icon: 'user' },
  { name: 'about', label: 'About', icon: 'info' },
] as const;

export const TabBar = ({ active, onChange }: TabBarProps) => (
  <View style={styles.bar} accessibilityRole="tablist">
    {TABS.map((tab) => (
      <TabItem
        key={tab.name}
        label={tab.label}
        icon={tab.icon}
        active={active === tab.name}
        onPress={() => onChange(tab.name)}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: 6,
    paddingBottom: 24,
    paddingHorizontal: 8,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});