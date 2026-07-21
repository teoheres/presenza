import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { loadSession, saveSession, clearSession } from './src/session';
import { getMe, refreshSession } from './src/api';
import PhoneEntryScreen from './src/screens/PhoneEntryScreen';
import OtpVerifyScreen from './src/screens/OtpVerifyScreen';
import AgeGateScreen from './src/screens/AgeGateScreen';
import HomeScreen from './src/screens/HomeScreen';
import { colors } from './src/styles/theme';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [screen, setScreen] = useState('phone');
  const [session, setSession] = useState(null);
  const [phoneNotice, setPhoneNotice] = useState(null);

  useEffect(() => {
    async function bootstrap() {
      const stored = await loadSession();
      if (!stored?.accessToken) {
        setBooting(false);
        return; // no session -> stays on 'phone'
      }
      setSession(stored);
      try {
        // Ask the server who we are - the source of truth for age_verified.
        const { user } = await getMe(stored.accessToken);
        setScreen(user.age_verified ? 'home' : 'ageGate');
      } catch (err) {
        if (err.unauthorized) {
          // Access token expired/invalid - try one refresh, else log out.
          let recovered = false;
          if (stored.refreshToken) {
            try {
              const { access_token } = await refreshSession(stored.refreshToken);
              const next = { ...stored, accessToken: access_token };
              await saveSession(next);
              setSession(next);
              const { user } = await getMe(access_token);
              setScreen(user.age_verified ? 'home' : 'ageGate');
              recovered = true;
            } catch {
              /* refresh failed - fall through to logout */
            }
          }
          if (!recovered) {
            await clearSession();
            setSession(null);
            setScreen('phone');
          }
        } else {
          // Network/server hiccup, not an auth failure - don't punish the user.
          // Trust the stored flag so an offline boot still works.
          setScreen(stored.ageVerified ? 'home' : 'ageGate');
        }
      } finally {
        setBooting(false);
      }
    }
    bootstrap();
  }, []);

  function handleCodeSent(phone) {
    setSession((prev) => ({ ...prev, phone }));
    setScreen('otp');
  }

  async function handleVerified({ accessToken, refreshToken }) {
    const next = { phone: session?.phone, accessToken, refreshToken, ageVerified: false };
    await saveSession(next);
    setSession(next);
    setScreen('ageGate');
  }

  async function handleAgeGateSuccess() {
    const next = { ...session, ageVerified: true };
    await saveSession(next);
    setSession(next);
    setScreen('home');
  }

  async function handleBlocked(message) {
    await clearSession();
    setSession(null);
    setPhoneNotice(message);
    setScreen('phone');
  }

  async function handleLogout() {
    await clearSession();
    setSession(null);
    setPhoneNotice(null);
    setScreen('phone');
  }

  if (booting) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.text} />
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <>
      {screen === 'phone' && (
        <PhoneEntryScreen onCodeSent={handleCodeSent} notice={phoneNotice} />
      )}
      {screen === 'otp' && (
        <OtpVerifyScreen
          phone={session?.phone}
          onVerified={handleVerified}
          onChangeNumber={() => setScreen('phone')}
        />
      )}
      {screen === 'ageGate' && (
        <AgeGateScreen
          accessToken={session?.accessToken}
          onSuccess={handleAgeGateSuccess}
          onBlocked={handleBlocked}
        />
      )}
      {screen === 'home' && (
        <HomeScreen accessToken={session?.accessToken} onLogout={handleLogout} />
      )}
      <StatusBar style="light" />
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});