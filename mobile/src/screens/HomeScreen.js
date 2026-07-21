import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { getHealth, registerPushToken } from '../api';
import { registerForPushNotificationsAsync } from '../push';
import { colors, spacing } from '../styles/theme';

export default function HomeScreen({ accessToken, onLogout }) {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: 'unreachable', db: false }));
  }, []);

  useEffect(() => {
    registerForPushNotificationsAsync()
      .then((token) => {
        if (token) return registerPushToken(accessToken, token, Platform.OS);
      })
      .catch((err) => console.warn('Push token registration failed:', err));
  }, [accessToken]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ești înăuntru!</Text>
      <Text style={styles.subtitle}>Bine ai venit în Presenza.</Text>

      {health ? (
        <View style={styles.devCard}>
          <Text style={styles.devLine}>API: {health.status}</Text>
          <Text style={styles.devLine}>Bază de date: {health.db ? 'conectată' : 'neconectată'}</Text>
        </View>
      ) : null}

      <Pressable style={styles.button} onPress={onLogout}>
        <Text style={styles.buttonText}>Deconectare</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  title: { color: colors.text, fontSize: 28, fontWeight: '500' },
  subtitle: { color: colors.textMuted, fontSize: 16 },
  devCard: { alignItems: 'center', gap: 4, marginTop: spacing.lg },
  devLine: { color: colors.textMuted, fontSize: 13 },
  button: {
    marginTop: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 4,
  },
  buttonText: { color: colors.textMuted, fontSize: 14 },
});
