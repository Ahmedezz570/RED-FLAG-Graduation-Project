import { useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';

import { Button } from '../components/atoms';
import { AuthTemplate } from '../components/templates';
import { RegisterForm } from '../components/organisms';
import { colors } from '../styles/tokens';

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
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  const pickFromGallery = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        notify('Permission needed', 'Please allow access to your photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets?.[0]) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch {
      notify('Error', 'Could not open your gallery.');
    }
  };

  const takePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        notify('Permission needed', 'Please allow camera access.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets?.[0]) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch {
      notify('Error', 'Could not open the camera.');
    }
  };

  const handleSubmit = (values: RegisterValues) => {
    onAuthenticated({
      name: values.fullName.trim(),
      email: values.email,
      photoUri,
    });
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
      <View style={styles.photoSection}>
        <Pressable
          onPress={pickFromGallery}
          accessibilityRole="button"
          accessibilityLabel="Add profile photo"
          style={styles.avatar}
        >
          {photoUri ? (
            <Image
              source={{ uri: photoUri }}
              style={styles.avatarImage}
            />
          ) : (
            <Text style={styles.avatarPlaceholder}>📷</Text>
          )}
        </Pressable>

        <View style={styles.photoActions}>
          <Button
            title="Choose from gallery"
            variant="outline"
            onPress={pickFromGallery}
          />

          {Platform.OS !== 'web' && (
            <Button
              title="Take a photo"
              variant="link"
              onPress={takePhoto}
            />
          )}

          {photoUri && (
            <Button
              title="Remove photo"
              variant="link"
              onPress={() => setPhotoUri(null)}
            />
          )}
        </View>
      </View>

      <RegisterForm
        onSubmit={handleSubmit}
        onGoToLogin={() => onNavigate('login')}
      />

      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.or}>OR</Text>
        <View style={styles.line} />
      </View>

      <Text style={styles.googleText}>Sign up with Google</Text>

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
  photoSection: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    fontSize: 32,
  },
  photoActions: {
    alignItems: 'center',
    gap: 4,
  },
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
  googleText: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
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