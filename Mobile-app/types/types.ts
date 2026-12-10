import type { ReactNode } from 'react';
import type { TextInputProps } from 'react-native';

export type ScreenName = 'splash' | 'login' | 'register';
export type TabName = 'home' | 'scan' | 'profile' | 'about';
export type AppScreen = ScreenName | TabName;
export type IconName =
  | 'home'
  | 'scan'
  | 'user'
  | 'info'
  | 'chevron-down'
  | 'shield'
  | 'message'
  | 'link'
  | 'alert'
  | 'check'
  | 'edit';

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

export interface TabItemProps {
  label: string;
  icon: IconName;
  active: boolean;
  onPress: () => void;
}

export interface TabBarProps {
  active: TabName;
  onChange: (tab: TabName) => void;
}

export interface LoginValues {
  email: string;
  password: string;
}

export interface RegisterValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type FormErrors<T> = Partial<Record<keyof T, string>>;

export type ButtonVariant = 'primary' | 'link' | 'outline';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
}

export interface InputProps extends TextInputProps {
  hasError?: boolean;
}

export interface LogoProps {
  size?: number;
  inverted?: boolean;
}

export interface FormFieldProps extends InputProps {
  label: string;
  error?: string;
}

export interface LoginFormProps {
  onSubmit: (values: LoginValues) => Promise<string | null>;
  onGoToRegister: () => void;
}

export interface RegisterFormProps {
  onSubmit: (values: RegisterValues) => Promise<string | null>;
  onGoToLogin: () => void;
}

export interface AuthTemplateProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export interface SplashPageProps {
  onFinish: () => void;
  durationMs?: number;
}

export interface AuthPageProps {
  onNavigate: (screen: AppScreen) => void;
  onAuthenticated: (user: ProfileUser, session: AppSession) => void;
}

export interface AppSession {
  accountToken: string;
  scanToken: string | null;
  scanError?: string;
}

export type ScanMode = 'message' | 'link';

export interface ScanResult {
  verdict: 'caution' | 'no-flags';
  reason: string;
  nextStep: string;
}

export type ScanRequest = (mode: ScanMode, input: string) => Promise<ScanResult>;

export interface ProfileUser {
  name: string;
  email: string;
  phone: string;
  photoUri?: string | null;
}

export interface NotificationSettings {
  spamAlerts: boolean;
  securityTips: boolean;
}

export interface ProfilePageProps {
  user: ProfileUser;
  notifications: NotificationSettings;
  onSignOut: () => void;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onPhotoChange: (uri: string) => Promise<void>;
  onUpdateUser: (changes: Partial<Pick<ProfileUser, 'name' | 'phone'>>) => Promise<void>;
  onNotificationsChange: (settings: NotificationSettings) => void;
}
