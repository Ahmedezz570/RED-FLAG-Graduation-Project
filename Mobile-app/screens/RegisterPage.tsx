import { Alert, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/atoms';
import { AuthTemplate } from '../components/templates';
import { RegisterForm } from '../components/organisms';
import { colors } from '../styles/tokens';
import {
  getErrorMessage,
  getMe,
  login,
  register,
  toProfileUser,
} from '../services/api';

import type {
  AuthPageProps,
  RegisterValues,
} from '../types/types';

const notify = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

export const RegisterPage = ({
  onNavigate,
  onAuthenticated,
}: AuthPageProps) => {
  const handleSubmit = async (values: RegisterValues): Promise<string | null> => {
    try {
      await register(values.fullName, values.email, values.password);
      const token = await login(values.email, values.password);
      const me = await getMe(token);
      onAuthenticated(toProfileUser(me), token);
      return null;
    } catch (error) {
      return getErrorMessage(error);
    }
  };

  const handleGoogleSignIn = () => {
    notify(
      'Google Sign-In',
      'Google authentication will be available after configuration.'
    );
  };

  return (
    <AuthTemplate
      title="Create your account"
      subtitle="It only takes a minute."
    >
      <RegisterForm
        onSubmit={handleSubmit}
        onGoToLogin={() => onNavigate('login')}
      />

      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.or}>OR</Text>
        <View style={styles.line} />
      </View>

      <Pressable
        style={styles.googleCircle}
        onPress={handleGoogleSignIn}
        accessibilityRole="button"
        accessibilityLabel="Sign up with Google"
      >
        <Image
          source={require('../assets/google-logo.png')}
          style={styles.googleLogo}
          resizeMode="contain"
        />
      </Pressable>
    </AuthTemplate>
  );
};

const styles = StyleSheet.create({
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 18,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  or: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  googleCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  googleLogo: {
    width: 32,
    height: 32,
  },
});