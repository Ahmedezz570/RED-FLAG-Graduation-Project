
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { SplashPage } from './screens/SplashPage';
import { LoginPage } from './screens/LoginPage';
import { RegisterPage } from './screens/RegisterPage';
import { HomePage } from './screens/HomePage';
import { AiScanPage } from './screens/AiScanPage';
import { ProfilePage } from './screens/ProfilePage';
import { AboutPage } from './screens/AboutPage';

import { TabBar } from './components/organisms/TabBar';
import { useScanHistory } from './features/scan/useScanHistory';
import { toScanResult } from './features/scan/scanHistory';
import { notificationScanModule } from './features/notifications/notificationScanModule';
import { colors, dashboardColors } from './styles/tokens';
import {
  ApiError,
  API_URL,
  USE_LOCAL_SCAN_API,
  changePassword,
  scanInput,
  toProfileUser,
  uploadProfileImage,
  updateMe,
} from './services/api';

import type {
  AppScreen,
  AppSession,
  NotificationSettings,
  ProfileUser,
  ScanMode,
  ScanRequest,
  TabName,
} from './types/types';

const EMPTY_USER: ProfileUser = {
  name: '',
  email: '',
  phone: '',
  photoUri: null,
};

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  spamAlerts: true,
  securityTips: true,
};

const notify = (title: string, message: string) => {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
};

const notificationScanner = notificationScanModule;

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [user, setUser] = useState<ProfileUser>(EMPTY_USER);
  const [session, setSession] = useState<AppSession | null>(null);
  const activeSession = useRef<AppSession | null>(null);
  const token = session?.accountToken ?? null;
  const scanToken = session?.scanToken ?? null;
  const scanError = session?.scanError;
  const [scanMode, setScanMode] = useState<ScanMode>('message');
  const [notifications, setNotifications] = useState<NotificationSettings>(DEFAULT_NOTIFICATIONS);

  const navigate = useCallback((nextScreen: AppScreen) => {
    console.log('Navigating to:', nextScreen);
    setScreen(nextScreen);
  }, []);

  const goToLogin = useCallback(() => {
    navigate('login');
  }, [navigate]);

  const updateSession = useCallback((nextSession: AppSession | null) => {
    activeSession.current = nextSession;
    setSession(nextSession);
  }, []);

  const handleAuthenticated = useCallback((authUser: ProfileUser, authSession: AppSession) => {
    updateSession(authSession);
    notificationScanner?.setSession?.(API_URL, authSession.accountToken);
    setUser(authUser);
    navigate('home');
  }, [navigate, updateSession]);

  const handleScan = useCallback((mode: ScanMode) => {
    setScanMode(mode);
    navigate('scan');
  }, [navigate]);

  const handleSignOut = useCallback(() => {
    updateSession(null);
    notificationScanner?.setSession?.(API_URL, null);
    setUser(EMPTY_USER);
    setNotifications(DEFAULT_NOTIFICATIONS);
    navigate('login');
  }, [navigate, updateSession]);

  useEffect(() => () => notificationScanner?.setSession?.(API_URL, null), []);

  const expireSession = useCallback((expiredToken: string) => {
    if (activeSession.current?.accountToken !== expiredToken) return;
    handleSignOut();
    notify('Session expired', 'Please log in again.');
  }, [handleSignOut]);

  const expireScanSession = useCallback((expiredToken: string) => {
    const current = activeSession.current;
    if (current?.scanToken !== expiredToken) return;
    if (!USE_LOCAL_SCAN_API) {
      expireSession(expiredToken);
      return;
    }
    updateSession({
      ...current,
      scanToken: null,
      scanError: 'The local scan session expired. Sign out and log in again to reconnect.',
    });
  }, [expireSession, updateSession]);

  const { history, refreshHistory } = useScanHistory(scanToken, expireScanSession);
  const homeHistory = scanError ? { entries: [], error: scanError } : history;

  const scan = useCallback<ScanRequest>(async (mode, input) => {
    if (!scanToken) throw new ApiError(scanError ?? 'Log in to run a scan.', 401);
    try {
      const result = toScanResult(await scanInput(scanToken, mode, input));
      if (!result) throw new ApiError('The scanner returned an invalid result. Please try again.', 502);
      if (activeSession.current?.scanToken === scanToken) refreshHistory();
      return result;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) expireScanSession(scanToken);
      throw error;
    }
  }, [scanToken, scanError, refreshHistory, expireScanSession]);

  const guardSession = useCallback(
    (error: unknown): never => {
      if (error instanceof ApiError && error.status === 401) {
        handleSignOut();
        notify('Session expired', 'Please log in again.');
      }
      throw error;
    },
    [handleSignOut]
  );

  const handleUpdateUser = useCallback(
    async (changes: Partial<Pick<ProfileUser, 'name' | 'phone'>>) => {
      if (!token) return;
      try {
        const updated = await updateMe(token, changes);
        setUser(toProfileUser(updated));
      } catch (error) {
        guardSession(error);
      }
    },
    [token, guardSession]
  );

const handlePhotoChange = useCallback(
  async (imageUri: string) => {
    if (!token) return;
    try {
      const updated = await uploadProfileImage(token, imageUri);
      setUser(toProfileUser(updated));
    } catch (error) {
      guardSession(error);
    }
  },
  [token, guardSession]
);

  const handleChangePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!token) return;
      try {
        await changePassword(token, currentPassword, newPassword);
      } catch (error) {
        guardSession(error);
      }
    },
    [token, guardSession]
  );

  const isAuthScreen =
    screen === 'splash' ||
    screen === 'login' ||
    screen === 'register';

  const activeTab: TabName =
    screen === 'about' ? 'profile' : (screen as TabName);

  return (
    <>
      <StatusBar
        style={screen === 'splash' ? 'light' : 'dark'}
      />

      {screen === 'splash' && (
        <SplashPage onFinish={goToLogin} />
      )}

      {screen === 'login' && (
        <View style={styles.authContainer}>
          <LoginPage
            onNavigate={navigate}
            onAuthenticated={handleAuthenticated}
          />
        </View>
      )}

      {screen === 'register' && (
        <View style={styles.authContainer}>
          <RegisterPage
            onNavigate={navigate}
            onAuthenticated={handleAuthenticated}
          />
        </View>
      )}

      {!isAuthScreen && (
        <View style={styles.main}>
          <View style={[styles.body, screen === 'home' && styles.dashboard]}>
            {screen === 'home' && (
              <HomePage
                name={user.name}
                onScan={handleScan}
                history={homeHistory}
                onRetryHistory={scanToken ? refreshHistory : undefined}
              />
            )}

            {screen === 'scan' && (
              <AiScanPage
                key={scanMode}
                initialMode={scanMode}
                scan={scan}
              />
            )}

            {screen === 'profile' && (
              <ProfilePage
                user={user}
                notifications={notifications}
                onSignOut={handleSignOut}
                onChangePassword={handleChangePassword}
                onPhotoChange={handlePhotoChange}
                onUpdateUser={handleUpdateUser}
                onNotificationsChange={setNotifications}
              />
            )}

            {screen === 'about' && (
              <AboutPage
                onBack={() => navigate('profile')}
              />
            )}
          </View>

          <TabBar
            active={activeTab}
            onChange={navigate}
          />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  authContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  main: {
    flex: 1,
    backgroundColor: colors.background,
  },
  body: {
    flex: 1,
    paddingTop: Platform.select({
      ios: 44,
      default: 32,
    }),
  },
  dashboard: { backgroundColor: dashboardColors.canvas },
});
