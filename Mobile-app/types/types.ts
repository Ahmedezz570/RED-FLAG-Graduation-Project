
import { useState } from 'react';
import { StyleSheet, View, Text, TextInput, Pressable } from 'react-native';
import { Button } from '../atoms';
import { FormField } from '../molecules';
import type {
  FormErrors,
  RegisterFormProps,
  RegisterValues,
} from '../../types/types';

const validate = (v: RegisterValues): FormErrors<RegisterValues> => {
  const errors: FormErrors<RegisterValues> = {};

  if (!v.fullName.trim())
    errors.fullName = 'Full name is required';

  if (!/^\S+@\S+\.\S+$/.test(v.email))
    errors.email = 'Enter a valid email address';

  if (v.password.length < 8)
    errors.password = 'Password must be at least 8 characters';

  if (v.confirmPassword !== v.password)
    errors.confirmPassword = 'Passwords do not match';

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

  const set = (key: keyof RegisterValues) => (text: string) =>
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
        label="Full Name"
        autoCapitalize="words"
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
        label="Confirm Password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        value={values.confirmPassword}
        onChangeText={set('confirmPassword')}
        error={errors.confirmPassword}
      />

      <Button
        title="Create Account"
        onPress={handleSubmit}
      />

      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.or}>OR</Text>
        <View style={styles.line} />
      </View>

      <Pressable style={styles.googleButton}>
        <Text style={styles.googleText}>
          Sign up with Google
        </Text>
      </Pressable>

      <View style={styles.bottom}>
        <Button
          title="Already have an account? Login"
          variant="outline"
          onPress={onGoToLogin}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: 12,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#DDDDDD',
  },
  or: {
    color: '#888888',
  },
  googleButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#15306E',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleText: {
    color: '#15306E',
    fontSize: 14,
    fontWeight: '600',
  },
  bottom: {
    marginTop: 12,
  },
});
