import { StyleSheet, TextInput } from 'react-native';
import { colors, radius } from '../../styles/tokens';
import type { InputProps } from '../../types/types';

export const Input = ({ hasError, style, ...rest }: InputProps) => (
  <TextInput
    placeholderTextColor={colors.muted}
    style={[styles.input, hasError && styles.error, style]}
    {...rest}
  />
);

const styles = StyleSheet.create({
  input: {
    height: 52,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 50,
  },
  error: { borderColor: '#D92D20' },
});