import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Logo } from '../atoms/Logo';
import { colors, radius } from '../../styles/tokens';
import type { AuthTemplateProps } from '../../types/types';

export const AuthTemplate = ({ title, subtitle, children }: AuthTemplateProps) => (
  <KeyboardAvoidingView
    style={styles.root}
    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
  >
    <ScrollView
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Logo size={64} />
        <Text style={styles.brand}>RED FLAG</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.body}>{children}</View>
      </View>

      <Text style={styles.footer}>Stay safe from scams and spam.</Text>
    </ScrollView>
  </KeyboardAvoidingView>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F6F7F9' },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.select({ ios: 64, default: 48 }),
    paddingBottom: 32,
  },
  header: { alignItems: 'center', gap: 10, marginBottom: 24 },
  brand: { color: colors.text, fontSize: 18, fontWeight: '800', letterSpacing: 2 },
  card: {
    padding: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  title: { color: colors.text, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
  },
  body: { marginTop: 22 },
  footer: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 20 },
});