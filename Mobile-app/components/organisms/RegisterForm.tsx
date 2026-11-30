
import { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
} from 'react-native';

import { Button } from '../atoms';
import { FormField } from '../molecules';
import { colors } from '../../styles/tokens';

import type {
  FormErrors,
  RegisterFormProps,
  RegisterValues,
} from '../../types/types';

const validate = (
  v: RegisterValues
): FormErrors<RegisterValues> => {
  const errors: FormErrors<RegisterValues> = {};

  if (v.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full name';
  }

  if (!/^\S+@\S+\.\S+$/.test(v.email)) {
    errors.email = 'Enter a valid email address';
  }

  if (v.password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }

  if (v.confirmPassword !== v.password) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
};

export const RegisterForm = ({
  onSubmit,
  onGoToLogin,
}: RegisterFormProps) => {
  const [values, setValues] = useState<RegisterValues>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState<FormErrors<RegisterValues>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key: keyof RegisterValues) => (text: string) =>
    setValues((prev) => ({ ...prev, [key]: text }));

  const handleSubmit = async () => {
    if (loading) return;
    const found = validate(values);
    setErrors(found);
    setFormError('');

    if (Object.keys(found).length > 0) return;

    setLoading(true);
    const message = await onSubmit(values);
    setLoading(false);
    if (message) setFormError(message);
  };

  return (
    <View style={styles.form}>
      <FormField
        label="Full name"
        autoCapitalize="words"
        autoComplete="name"
        value={values.fullName}
        onChangeText={set('fullName')}
        error={errors.fullName}
      />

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
        autoComplete="new-password"
        value={values.password}
        onChangeText={set('password')}
        error={errors.password}
      />

      <FormField
        label="Confirm password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        value={values.confirmPassword}
        onChangeText={set('confirmPassword')}
        error={errors.confirmPassword}
      />

      {formError ? <Text style={styles.formError}>{formError}</Text> : null}

      <View style={styles.submitContainer}>
        <Button
          title={loading ? 'Creating account...' : 'Create Account'}
          onPress={handleSubmit}
          disabled={loading}
        />
      </View>

      <Pressable
        onPress={onGoToLogin}
        style={styles.loginLink}
      >
        <Text style={styles.loginText}>
          Already have an account?{' '}
          <Text style={styles.loginHighlight}>Log in</Text>
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: 14,
  },
  formError: {
    color: colors.error,
    fontSize: 14,
    textAlign: 'center',
  },
  submitContainer: {
    marginTop: 8,
  },
  loginLink: {
    alignItems: 'center',
    marginTop: 12,
    paddingVertical: 10,
  },
  loginText: {
    fontSize: 14,
    color: '#606770',
  },
  loginHighlight: {
    color: '#1877F2',
    fontWeight: '700',
  },
});
