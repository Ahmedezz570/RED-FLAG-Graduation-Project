import { useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Button } from '../components/atoms';
import { ContentTemplate } from '../components/templates/ContentTemplate';
import { colors, radius, space } from '../styles/tokens';
import type { ProfilePageProps } from '../types/types';

type Sheet = null | 'settings' | 'source';

const notify = (title: string, message: string) => {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const ProfilePage = ({
  user,
  onOpenAbout,
  onSignOut,
  onResetPassword,
  onPhotoChange,
}: ProfilePageProps) => {
  const [sheet, setSheet] = useState<Sheet>(null);

  const initials = user.name.trim().split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '').join('').toUpperCase();

  // لازم نقفل الـ Modal الأول، وبعدين نفتح الكاميرا/الجاليري
  const closeThen = async (action: () => Promise<void>) => {
    setSheet(null);
    await wait(Platform.OS === 'ios' ? 500 : 150);
    try {
      await action();
    } catch (e) {
      console.warn('Image picker error', e);
      notify('Error', 'Something went wrong. Please try again.');
    }
  };

  const pickFromGallery = () =>
    closeThen(async () => {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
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
      if (!result.canceled && result.assets?.[0]) onPhotoChange(result.assets[0].uri);
    });

  const takePhoto = () =>
    closeThen(async () => {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        notify('Permission needed', 'Please allow camera access.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!result.canceled && result.assets?.[0]) onPhotoChange(result.assets[0].uri);
    });

  const handleResetPassword = () => {
    setSheet(null);
    onResetPassword();
  };

  return (
    <ContentTemplate title="Profile" description="Your RED FLAG account details.">
      <View style={styles.card}>
        <Pressable
          onPress={() => setSheet('source')}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          style={styles.avatarWrap}
        >
          <View style={styles.avatar}>
            {user.photoUri ? (
              <Image source={{ uri: user.photoUri }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.initials}>{initials || '•'}</Text>
            )}
          </View>
          <View style={styles.cameraBadge}>
            <Text style={styles.cameraIcon}>📷</Text>
          </View>
        </Pressable>
        <View style={styles.identity}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button title="Settings" variant="outline" onPress={() => setSheet('settings')} />
        <Button title="About RED FLAG" variant="outline" onPress={onOpenAbout} />
        <Button title="Sign out" variant="link" onPress={onSignOut} />
      </View>

      <Modal
        visible={sheet !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSheet(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSheet(null)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            {sheet === 'settings' ? (
              <>
                <Text style={styles.sheetTitle}>Settings</Text>
                <Button title="Change photo" variant="outline" onPress={() => setSheet('source')} />
                <Button title="Reset password" variant="outline" onPress={handleResetPassword} />
                <Button title="Close" variant="link" onPress={() => setSheet(null)} />
              </>
            ) : (
              <>
                <Text style={styles.sheetTitle}>Profile photo</Text>
                <Button title="Take a photo" variant="outline" onPress={takePhoto} />
                <Button title="Choose from gallery" variant="outline" onPress={pickFromGallery} />
                <Button title="Cancel" variant="link" onPress={() => setSheet(null)} />
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </ContentTemplate>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s2,
    padding: space.s2,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
  },
  avatarWrap: { width: 56, height: 56 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  avatarImage: { width: '100%', height: '100%' },
  cameraBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background ?? '#fff',
    borderWidth: 1,
    borderColor: colors.border,
  },
  cameraIcon: { fontSize: 12 },
  initials: { color: colors.onPrimary, fontSize: 19, fontWeight: '700' },
  identity: { flex: 1, gap: 4 },
  name: { color: colors.text, fontSize: 19, fontWeight: '700' },
  email: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  actions: { gap: space.s2 },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    gap: space.s2,
    padding: space.s2,
    paddingBottom: space.s2 * 2,
    backgroundColor: colors.background ?? '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  sheetTitle: { color: colors.text, fontSize: 19, fontWeight: '700' },
});