import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Button } from '../components/atoms/Button';
import { Input } from '../components/atoms/Input';
import { Icon } from '../components/atoms/Icon';
import { ContentTemplate } from '../components/templates/ContentTemplate';
import { colors, radius, space } from '../styles/tokens';
import type { ProfilePageProps } from '../types/types';

type EditableField = 'name' | 'phone';
type EditingState = EditableField | 'password' | null;
type PickedAsset = ImagePicker.ImagePickerAsset;

const notify = (title: string, message: string) => {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const PHONE_PATTERN = /^\+?[0-9\s-]{7,15}$/;

const errorText = (e: unknown) =>
  e instanceof Error ? e.message : 'Something went wrong. Please try again.';

// يصغّر الصورة (400px) ويضغطها قبل الرفع عشان السيرفر مايرفضهاش (413)
const toDataUri = async (asset: PickedAsset): Promise<string | null> => {
  const result = await ImageManipulator.manipulateAsync(
    asset.uri,
    [{ resize: { width: 400 } }],
    { compress: 0.5, format: ImageManipulator.SaveFormat.JPEG, base64: true }
  );
  return result.base64 ? `data:image/jpeg;base64,${result.base64}` : null;
};

// يحول أي شكل للصورة (string أو object) إلى string صالح لـ <Image uri>
const getPhotoUri = (photo: unknown): string | null => {
  if (!photo) return null;
  if (typeof photo === 'string') return photo;
  if (typeof photo === 'object') {
    const p = photo as { uri?: unknown; url?: unknown; secure_url?: unknown };
    const candidate = p.uri ?? p.url ?? p.secure_url;
    return typeof candidate === 'string' ? candidate : null;
  }
  return null;
};

export const ProfilePage = ({
  user,
  notifications,
  onSignOut,
  onChangePassword,
  onPhotoChange,
  onUpdateUser,
  onNotificationsChange,
}: ProfilePageProps) => {
  const [photoSheet, setPhotoSheet] = useState(false);
  const [editing, setEditing] = useState<EditingState>(null);
  const [draft, setDraft] = useState('');
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const initials = user.name.trim().split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '').join('').toUpperCase();

  const photoUri = getPhotoUri(user.photoUri);

  const closeThen = async (action: () => Promise<void>) => {
    setPhotoSheet(false);
    await wait(Platform.OS === 'ios' ? 500 : 150);
    try {
      await action();
    } catch (e) {
      console.warn('Image picker error', e);
      notify('Error', 'Something went wrong. Please try again.');
    }
  };

  const uploadPhoto = async (asset: PickedAsset) => {
    setUploading(true);
    try {
      const dataUri = await toDataUri(asset);
      if (!dataUri) {
        notify('Error', 'Could not read the selected image. Please try again.');
        return;
      }
      await onPhotoChange(dataUri);
    } catch (e) {
      notify('Could not update photo', errorText(e));
    } finally {
      setUploading(false);
    }
  };

  const pickFromGallery = () =>
    closeThen(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.4,
      });
      if (!result.canceled && result.assets?.[0]) await uploadPhoto(result.assets[0]);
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
        quality: 0.4,
      });
      if (!result.canceled && result.assets?.[0]) await uploadPhoto(result.assets[0]);
    });

  const startEdit = (field: EditableField) => {
    setEditing(field);
    setDraft(user[field] ?? '');
    setError('');
  };

  const startPasswordEdit = () => {
    setEditing('password');
    setPasswords({ current: '', next: '', confirm: '' });
    setError('');
  };

  const cancelEdit = () => {
    setEditing(null);
    setDraft('');
    setPasswords({ current: '', next: '', confirm: '' });
    setError('');
  };

  const saveEdit = async () => {
    if (editing !== 'name' && editing !== 'phone') return;
    const value = draft.trim();
    if (editing === 'name' && value.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (editing === 'phone' && !PHONE_PATTERN.test(value)) {
      setError('Please enter a valid phone number.');
      return;
    }
    setSaving(true);
    try {
      await onUpdateUser(editing === 'name' ? { name: value } : { phone: value });
      cancelEdit();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async () => {
    if (!passwords.current) {
      setError('Please enter your current password.');
      return;
    }
    if (passwords.next.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await onChangePassword(passwords.current, passwords.next);
      cancelEdit();
      notify('Password updated', 'Your password has been changed.');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const setPassword = (key: 'current' | 'next' | 'confirm') => (text: string) => {
    setPasswords((prev) => ({ ...prev, [key]: text }));
    if (error) setError('');
  };

  const renderEditable = (field: EditableField, label: string, placeholder: string) => {
    const isEditing = editing === field;
    const value = user[field];

    if (isEditing) {
      return (
        <View style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <Input
            value={draft}
            onChangeText={(text) => {
              setDraft(text);
              if (error) setError('');
            }}
            placeholder={placeholder}
            hasError={Boolean(error)}
            autoFocus
            keyboardType={field === 'phone' ? 'phone-pad' : 'default'}
            autoCapitalize={field === 'name' ? 'words' : 'none'}
            accessibilityLabel={label}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.editActions}>
            <View style={styles.editAction}>
              <Button title={saving ? 'Saving...' : 'Save'} onPress={saveEdit} disabled={saving} />
            </View>
            <View style={styles.editAction}>
              <Button title="Cancel" variant="outline" onPress={cancelEdit} disabled={saving} />
            </View>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.row}>
        <View style={styles.rowLine}>
          <View style={styles.rowText}>
            <Text style={styles.label}>{label}</Text>
            <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={1}>
              {value || placeholder}
            </Text>
          </View>
          <Pressable
            onPress={() => startEdit(field)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${label}`}
            style={styles.editButton}
          >
            <Icon name="edit" size={20} color={colors.primary} />
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <ContentTemplate title="Profile" description="Your RED FLAG account details.">
      <View style={styles.avatarSection}>
        <Pressable
          onPress={() => setPhotoSheet(true)}
          disabled={uploading}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          style={styles.avatarWrap}
        >
          <View style={styles.avatar}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.initials}>{initials || '•'}</Text>
            )}
            {uploading ? (
              <View style={styles.uploading}>
                <ActivityIndicator color={colors.onPrimary} />
              </View>
            ) : null}
          </View>
          <View style={styles.editBadge}>
            <Icon name="edit" size={16} color={colors.onPrimary} />
          </View>
        </Pressable>
      </View>

      <View style={styles.card}>
        {renderEditable('name', 'Name', 'Add your name')}
        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowLine}>
            <View style={styles.rowText}>
              <Text style={styles.label}>Email</Text>
              <Text style={styles.value} numberOfLines={1}>{user.email}</Text>
            </View>
          </View>
        </View>
        <View style={styles.divider} />

        {renderEditable('phone', 'Phone', 'Add your phone number')}
        <View style={styles.divider} />

        {editing === 'password' ? (
          <View style={styles.row}>
            <Text style={styles.label}>Change password</Text>
            <Input
              value={passwords.current}
              onChangeText={setPassword('current')}
              placeholder="Current password"
              secureTextEntry
              autoCapitalize="none"
              autoFocus
              hasError={Boolean(error)}
              accessibilityLabel="Current password"
            />
            <Input
              value={passwords.next}
              onChangeText={setPassword('next')}
              placeholder="New password"
              secureTextEntry
              autoCapitalize="none"
              hasError={Boolean(error)}
              accessibilityLabel="New password"
            />
            <Input
              value={passwords.confirm}
              onChangeText={setPassword('confirm')}
              placeholder="Confirm new password"
              secureTextEntry
              autoCapitalize="none"
              hasError={Boolean(error)}
              accessibilityLabel="Confirm new password"
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.editActions}>
              <View style={styles.editAction}>
                <Button
                  title={saving ? 'Saving...' : 'Save'}
                  onPress={savePassword}
                  disabled={saving}
                />
              </View>
              <View style={styles.editAction}>
                <Button title="Cancel" variant="outline" onPress={cancelEdit} disabled={saving} />
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.row}>
            <View style={styles.rowLine}>
              <View style={styles.rowText}>
                <Text style={styles.label}>Password</Text>
                <Text style={styles.value}>••••••••</Text>
              </View>
              <Pressable
                onPress={startPasswordEdit}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Change password"
                style={styles.editButton}
              >
                <Icon name="edit" size={20} color={colors.primary} />
              </Pressable>
            </View>
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Notifications</Text>

        <View style={styles.switchRow}>
          <View style={styles.rowText}>
            <Text style={styles.switchTitle}>Spam alerts</Text>
            <Text style={styles.switchHint}>
              Get notified when a message or link looks suspicious.
            </Text>
          </View>
          <Switch
            value={notifications.spamAlerts}
            onValueChange={(value) =>
              onNotificationsChange({ ...notifications, spamAlerts: value })
            }
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#ffffff"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.switchRow}>
          <View style={styles.rowText}>
            <Text style={styles.switchTitle}>Security tips</Text>
            <Text style={styles.switchHint}>
              Receive tips to stay safe from scams and phishing.
            </Text>
          </View>
          <Switch
            value={notifications.securityTips}
            onValueChange={(value) =>
              onNotificationsChange({ ...notifications, securityTips: value })
            }
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#ffffff"
          />
        </View>
      </View>

      <View style={styles.actions}>
        <Button title="Sign out" variant="link" onPress={onSignOut} />
      </View>

      <Modal
        visible={photoSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setPhotoSheet(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setPhotoSheet(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>Profile photo</Text>
            <Button title="Take a photo" variant="outline" onPress={takePhoto} />
            <Button title="Choose from gallery" variant="outline" onPress={pickFromGallery} />
            <Button title="Cancel" variant="link" onPress={() => setPhotoSheet(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </ContentTemplate>
  );
};

const styles = StyleSheet.create({
  avatarSection: { alignItems: 'center' },
  avatarWrap: { width: 104, height: 104 },
  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  avatarImage: { width: '100%', height: '100%' },
  uploading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  initials: { color: colors.onPrimary, fontSize: 34, fontWeight: '700' },
  editBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.background,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  row: { paddingHorizontal: space.s2, paddingVertical: 14, gap: space.s1 },
  rowLine: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  rowText: { flex: 1, gap: 2 },
  label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  value: { color: colors.text, fontSize: 17, fontWeight: '600' },
  placeholder: { color: colors.muted, fontWeight: '400' },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: space.s2 },
  error: { color: colors.error, fontSize: 13, paddingHorizontal: 4 },
  editActions: { flexDirection: 'row', gap: space.s1, marginTop: 4 },
  editAction: { flex: 1 },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    paddingHorizontal: space.s2,
    paddingTop: 14,
    paddingBottom: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s2,
    paddingHorizontal: space.s2,
    paddingVertical: 12,
  },
  switchTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  switchHint: { color: colors.muted, fontSize: 13, lineHeight: 18 },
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
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  sheetTitle: { color: colors.text, fontSize: 19, fontWeight: '700' },
});
