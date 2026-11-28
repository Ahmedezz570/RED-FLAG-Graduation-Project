
import { useCallback, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { SplashPage } from './screens/SplashPage';
import { LoginPage } from './screens/LoginPage';
import { RegisterPage } from './screens/RegisterPage';
import { HomePage } from './screens/HomePage';
import { AiScanPage } from './screens/AiScanPage';
import { ProfilePage } from './screens/ProfilePage';
import { AboutPage } from './screens/AboutPage';

import { TabBar } from './components/organisms/TabBar';
import { colors } from './styles/tokens';

import type {
  AppScreen,
  ProfileUser,
  ScanMode,
  TabName,
} from './types/types';

const EMPTY_USER: ProfileUser = {
  name: '',
  email: '',
};

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [user, setUser] = useState<ProfileUser>(EMPTY_USER);
  const [scanMode, setScanMode] = useState<ScanMode>('message');

  const navigate = useCallback((nextScreen: AppScreen) => {
    console.log('Navigating to:', nextScreen);
    setScreen(nextScreen);
  }, []);

  const goToLogin = useCallback(() => {
    navigate('login');
  }, [navigate]);

  const handleAuthenticated = useCallback((authUser: ProfileUser) => {
    setUser(authUser);
    navigate('home');
  }, [navigate]);

  const handleScan = useCallback((mode: ScanMode) => {
    setScanMode(mode);
    navigate('scan');
  }, [navigate]);

  const handleSignOut = useCallback(() => {
    setUser(EMPTY_USER);
    navigate('login');
  }, [navigate]);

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
          <View style={styles.body}>
            {screen === 'home' && (
              <HomePage onScan={handleScan} />
            )}

            {screen === 'scan' && (
              <AiScanPage
                key={scanMode}
                initialMode={scanMode}
              />
            )}

            {screen === 'profile' && (
              <ProfilePage
                user={user}
                onOpenAbout={() => navigate('about')}
                onSignOut={handleSignOut}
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
});
