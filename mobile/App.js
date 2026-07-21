import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { loadSession, saveSession, clearSession } from './src/session';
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
    loadSession().then((stored) => {
      if (stored?.ageVerified) {
        setSession(stored);
        setScreen('home');
      } else if (stored?.accessToken) {
        setSession(stored);
        setScreen('ageGate');
      }
      setBooting(false);
    });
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
