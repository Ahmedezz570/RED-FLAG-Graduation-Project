import { useState } from 'react';
import { StyleSheet, View, Pressable, Text } from 'react-native';
import { Button } from '../atoms';
import { FormField } from '../molecules';
import { colors } from '../../styles/tokens';
import type { FormErrors, LoginFormProps, LoginValues } from '../../types/types';

const validate = (v: LoginValues): FormErrors<LoginValues> => {
  const errors: FormErrors<LoginValues> = {};

  if (!/^\S+@\S+\.\S+$/.test(v.email)) {
    errors.email = 'Enter a valid email address';
  }

  if (v.password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }

  return errors;
};

export const LoginForm = ({ onSubmit, onGoToRegister }: LoginFormProps) => {
  const [values, setValues] = useState<LoginValues>({
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState<FormErrors<LoginValues>>({});

  const set = (key: keyof LoginValues) => (text: string) =>
    setValues((prev) => ({ ...prev, [key]: text }));

  const handleSubmit = () => {
    const found = validate(values);
    setErrors(found);

    if (Object.keys(found).length === 0) {
      onSubmit(values);
    }
  };

  return (
    <View style={styles.form}>
      <FormField
        label="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={values.email}
        onChangeText={set('email')}
        error={errors.email}
      />

      <FormField
        label="Password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        value={values.password}
        onChangeText={set('password')}
        error={errors.password}
      />

      <Button title="Log in" onPress={handleSubmit} />

      <View style={styles.bottom}>
        <Text style={styles.normalText}>Don't have an account? </Text>
        <Pressable onPress={onGoToRegister}>
          <Text style={styles.linkText}>Create New Account</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: 12,
  },
  bottom: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  normalText: {
    color: colors.muted,
    fontSize: 14,
  },
  linkText: {
    color: '#1877F2',
    fontSize: 14,
    fontWeight: '700',
  },
});