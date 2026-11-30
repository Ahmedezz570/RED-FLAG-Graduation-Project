import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { dashboardColors, space } from '../../styles/tokens';
import { Logo } from '../atoms';

interface DashboardTemplateProps {
  firstName: string;
  children: ReactNode;
}

export const DashboardTemplate = ({ firstName, children }: DashboardTemplateProps) => (
  <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <View style={styles.inner}>
      <View style={styles.header}>
        <View style={styles.heading}>
          {firstName && <Text numberOfLines={1} style={styles.greeting}>Hi, {firstName}</Text>}
          <Text accessibilityRole="header" style={styles.title}>Red Flag</Text>
        </View>
        <View aria-hidden style={styles.brand}><Logo size={29} /></View>
      </View>
      {children}
    </View>
  </ScrollView>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: dashboardColors.canvas },
  content: { alignItems: 'center', paddingHorizontal: space.s2, paddingTop: 10, paddingBottom: space.s3 },
  inner: { width: '100%', maxWidth: 460, gap: space.s2 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s2 },
  heading: { flex: 1, minWidth: 0, gap: 1 },
  greeting: { color: dashboardColors.muted, fontSize: 13, lineHeight: 18 },
  title: { color: dashboardColors.text, fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.7 },
  brand: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: dashboardColors.surface,
    borderWidth: 1,
    borderColor: dashboardColors.border,
  },
});
